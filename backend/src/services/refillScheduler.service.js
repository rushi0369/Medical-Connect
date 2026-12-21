import mongoose from 'mongoose';
import { AUDIT_ACTION, NOTIFICATION_TYPE, ORDER_STATUS, ROLES } from '../config/constants.js';
import { env } from '../config/env.js';
import { Invoice, Order, StoreSettings, User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { recordAudit } from './audit.service.js';
import { sendRefillReminderEmail } from './email.service.js';
import { notify } from './notification.service.js';
import { isWhatsAppConfigured, sendRefillWhatsAppTemplate } from './whatsapp.service.js';

export const DEFAULT_REFILL_DAYS = 25;
const STARTUP_DELAY_MS = 15 * 1000;
const TICK_INTERVAL_MS = 60 * 1000; // Check tick every 1 minute (supports minute-level test mode)
const FULL_DAY_MODE_INTERVAL_MS = 6 * 60 * 60 * 1000; // Every 6 hours when using day-based schedule

let startupTimer = null;
let intervalTimer = null;
let isRunInProgress = false;
let lastDayModeCheckAt = 0;

function resolveDelayConfig(settings, daysOverride) {
  if (daysOverride != null) {
    return {
      delayMs: daysOverride * 24 * 60 * 60 * 1000,
      isMinuteMode: false,
      reminderDays: daysOverride,
      reminderMinutes: null,
    };
  }
  if (settings?.refillReminderMinutes && settings.refillReminderMinutes > 0) {
    return {
      delayMs: settings.refillReminderMinutes * 60 * 1000,
      isMinuteMode: true,
      reminderDays: settings.refillReminderDays ?? DEFAULT_REFILL_DAYS,
      reminderMinutes: settings.refillReminderMinutes,
    };
  }
  const reminderDays = settings?.refillReminderDays ?? DEFAULT_REFILL_DAYS;
  return {
    delayMs: reminderDays * 24 * 60 * 60 * 1000,
    isMinuteMode: false,
    reminderDays,
    reminderMinutes: null,
  };
}

function extractMedicinesText(order, invoice) {
  const items =
    (invoice?.lineItems?.length ? invoice.lineItems : null) ||
    (order?.lineItems?.length ? order.lineItems : null) ||
    (order?.requestedItems?.length ? order.requestedItems : null) ||
    [];

  if (items.length === 0) return 'Your previous prescription medicines';
  return items.map((item) => `${item.description} (x${item.quantity || 1})`).join(', ');
}

function getOrderDeliveredDate(order) {
  return order.deliveredAt || order.updatedAt || order.createdAt;
}

/**
 * Returns a map of customerId -> { isRefillDue, lastRefillReminderAt, latestDeliveredAt }
 * by inspecting each customer's most recent order.
 */
export async function getRefillStatusMapForCustomers(customerIds, { now = new Date() } = {}) {
  const result = new Map();
  if (!Array.isArray(customerIds) || customerIds.length === 0) return result;

  const settings = await StoreSettings.findOne().select('autoRefillEnabled refillReminderDays refillReminderMinutes').lean();
  const { delayMs } = resolveDelayConfig(settings);
  const cutoffMs = now.getTime() - delayMs;

  const latestOrders = await Order.aggregate([
    { $match: { customer: { $in: customerIds } } },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: '$customer',
        latestOrder: { $first: '$$ROOT' },
      },
    },
  ]);

  for (const entry of latestOrders) {
    const order = entry.latestOrder;
    const deliveredDate = order.status === ORDER_STATUS.DELIVERED ? getOrderDeliveredDate(order) : null;
    const isDue = Boolean(
      order.status === ORDER_STATUS.DELIVERED &&
        !order.refillReminderSentAt &&
        deliveredDate &&
        new Date(deliveredDate).getTime() <= cutoffMs,
    );

    result.set(String(entry._id), {
      isRefillDue: isDue,
      lastRefillReminderAt: order.refillReminderSentAt ?? null,
      latestOrderId: String(order._id),
      latestOrderNumber: order.orderNumber ?? null,
    });
  }

  return result;
}

/**
 * Finds all active customers whose latest order is DELIVERED, >= reminderDays old,
 * and has not yet had a refill reminder sent.
 */
export async function findDueRefillCandidates({ now = new Date(), days } = {}) {
  const settings = await StoreSettings.findOne().lean();
  const { delayMs, isMinuteMode, reminderDays, reminderMinutes } = resolveDelayConfig(settings, days);
  const cutoff = new Date(now.getTime() - delayMs);

  const latestPerCustomer = await Order.aggregate([
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: '$customer',
        order: { $first: '$$ROOT' },
      },
    },
    {
      $match: {
        'order.status': ORDER_STATUS.DELIVERED,
        'order.refillReminderSentAt': null,
      },
    },
  ]);

  const overdueEntries = latestPerCustomer.filter(({ order }) => {
    const deliveredAt = getOrderDeliveredDate(order);
    return deliveredAt && new Date(deliveredAt).getTime() <= cutoff.getTime();
  });

  if (overdueEntries.length === 0) {
    return { settings, reminderDays, reminderMinutes, isMinuteMode, cutoff, candidates: [] };
  }

  const customerIds = overdueEntries.map((e) => e._id);
  const orderIds = overdueEntries.map((e) => e.order._id);

  const [customers, invoices] = await Promise.all([
    User.find({ _id: { $in: customerIds }, role: ROLES.CUSTOMER, isActive: true }).lean(),
    Invoice.find({ order: { $in: orderIds } }).select('order lineItems').lean(),
  ]);

  const customerById = new Map(customers.map((c) => [String(c._id), c]));
  const invoiceByOrderId = new Map(invoices.map((inv) => [String(inv.order), inv]));

  const candidates = [];
  for (const { order } of overdueEntries) {
    const customer = customerById.get(String(order.customer));
    if (!customer) continue;
    candidates.push({
      customer,
      order,
      invoice: invoiceByOrderId.get(String(order._id)) ?? null,
    });
  }

  return { settings, reminderDays, reminderMinutes, isMinuteMode, cutoff, candidates };
}

/**
 * Checks for overdue 25-day refills and sends automatic Email + In-App Notifications.
 * Uses atomic findOneAndUpdate on Order.refillReminderSentAt to prevent duplicate sends.
 */
export async function processDueRefillReminders({ now = new Date(), actor = null, req = null, ignoreToggle = false } = {}) {
  if (mongoose.connection.readyState !== 1) {
    return { skipped: true, reason: 'db_disconnected', checked: 0, sentCount: 0, emailedCount: 0, notifiedCount: 0, skippedNoEmail: 0 };
  }

  if (isRunInProgress) {
    return { skipped: true, reason: 'already_running', checked: 0, sentCount: 0, emailedCount: 0, notifiedCount: 0, skippedNoEmail: 0 };
  }

  isRunInProgress = true;
  try {
    const { settings, reminderDays, reminderMinutes, isMinuteMode, candidates } = await findDueRefillCandidates({ now });

    if (!ignoreToggle && settings && settings.autoRefillEnabled === false) {
      return {
        skipped: true,
        reason: 'disabled',
        reminderDays,
        reminderMinutes,
        checked: 0,
        sentCount: 0,
        emailedCount: 0,
        whatsappCount: 0,
        notifiedCount: 0,
        skippedNoEmail: 0,
        whatsappConfigured: isWhatsAppConfigured(),
      };
    }

    const storeName = settings?.storeName || 'CK Medical';
    const helplinePhone = settings?.contactPhone || null;
    const replyTo = settings?.contactEmail || null;
    const emailEnabled = settings?.autoRefillEmailEnabled !== false;
    const whatsappEnabled = settings?.autoRefillWhatsappEnabled !== false && isWhatsAppConfigured();

    let sentCount = 0;
    let emailedCount = 0;
    let whatsappCount = 0;
    let notifiedCount = 0;
    let skippedNoEmail = 0;

    for (const { customer, order, invoice } of candidates) {
      // Claim the order atomically so overlapping triggers never send twice.
      const claimed = await Order.findOneAndUpdate(
        { _id: order._id, refillReminderSentAt: null },
        { $set: { refillReminderSentAt: now } },
        { returnDocument: 'after' },
      );
      if (!claimed) continue;

      const medicinesText = extractMedicinesText(order, invoice);
      const reorderUrl = `${env.CLIENT_URL}/customer/requests/new?reorder=${order._id}`;
      const deliveredDate = getOrderDeliveredDate(order);
      const elapsedMs = Math.max(60 * 1000, now.getTime() - new Date(deliveredDate).getTime());
      const daysSinceOrder = Math.max(1, Math.floor(elapsedMs / (24 * 60 * 60 * 1000)));
      const minutesSinceOrder = Math.max(1, Math.floor(elapsedMs / (60 * 1000)));
      const elapsedLabel = isMinuteMode
        ? `${minutesSinceOrder} ${minutesSinceOrder === 1 ? 'minute' : 'minutes'}`
        : `${daysSinceOrder} ${daysSinceOrder === 1 ? 'day' : 'days'}`;

      let sentEmail = false;
      let sentWhatsapp = false;
      let whatsappFailed = false;

      if (emailEnabled && customer.email) {
        try {
          await sendRefillReminderEmail({
            to: customer.email,
            fullName: customer.fullName,
            orderNumber: order.orderNumber,
            medicinesText,
            reorderUrl,
            storeName,
            helplinePhone,
            replyTo,
            daysSinceOrder,
            elapsedLabel,
          });
          emailedCount += 1;
          sentEmail = true;
        } catch (err) {
          console.error(`[RefillScheduler] Failed sending email to ${customer.email}:`, err.message);
        }
      } else if (!customer.email) {
        skippedNoEmail += 1;
      }

      if (whatsappEnabled && customer.phone) {
        try {
          const waRes = await sendRefillWhatsAppTemplate({
            toPhone: customer.phone,
            customerName: customer.fullName,
            daysSinceOrder: isMinuteMode ? minutesSinceOrder : daysSinceOrder,
            orderNumber: order.orderNumber,
            storeName,
            medicinesText,
            helplinePhone,
          });
          whatsappCount += 1;
          sentWhatsapp = true;
          await Order.updateOne(
            { _id: order._id },
            { $set: { refillWhatsappSentAt: now, refillWhatsappMessageId: waRes.messageId } },
          );
        } catch (err) {
          whatsappFailed = true;
          console.error(`[RefillScheduler] Failed sending WhatsApp to ${customer.phone}:`, err.message);
        }
      }

      // If both external channels failed (or the only configured channel failed), release the claim so next run retries cleanly.
      const emailAttemptedAndFailed = emailEnabled && Boolean(customer.email) && !sentEmail;
      if ((emailAttemptedAndFailed && !sentWhatsapp) || (whatsappFailed && !sentEmail && (!emailEnabled || !customer.email))) {
        await Order.updateOne({ _id: order._id }, { $unset: { refillReminderSentAt: 1 } });
        continue;
      }

      await notify({
        to: customer._id,
        type: NOTIFICATION_TYPE.REFILL_REMINDER,
        title: 'Medicine Refill Reminder',
        message: `It has been ${elapsedLabel} since order ${order.orderNumber} (${medicinesText}). Tap "Request Medicines" to repeat your order.`,
        order: order._id,
      });
      notifiedCount += 1;
      sentCount += 1;

      await recordAudit({
        actor: actor ?? undefined,
        action: AUDIT_ACTION.REFILL_REMINDER_SENT,
        entityType: 'Order',
        entityId: order._id,
        metadata: {
          customerId: String(customer._id),
          orderNumber: order.orderNumber,
          emailed: sentEmail,
          whatsappSent: sentWhatsapp,
          automatic: !actor,
          elapsedLabel,
        },
        req: req ?? undefined,
      });
    }

    return {
      skipped: false,
      reminderDays,
      reminderMinutes,
      checked: candidates.length,
      sentCount,
      emailedCount,
      whatsappCount,
      notifiedCount,
      skippedNoEmail,
      whatsappConfigured: isWhatsAppConfigured(),
    };
  } finally {
    isRunInProgress = false;
  }
}

async function loadCustomerRefillContext(customerId, { medicinesText, helplinePhone }) {
  if (!mongoose.isValidObjectId(customerId)) {
    throw new AppError(404, 'NOT_FOUND', 'Customer not found.');
  }

  const customer = await User.findOne({ _id: customerId, role: ROLES.CUSTOMER, isActive: true });
  if (!customer) throw new AppError(404, 'NOT_FOUND', 'Active customer not found.');

  const [settings, latestOrder] = await Promise.all([
    StoreSettings.findOne().lean(),
    Order.findOne({ customer: customer._id, status: ORDER_STATUS.DELIVERED }).sort({ createdAt: -1 }).populate('invoice', 'lineItems'),
  ]);

  const fallbackOrder =
    latestOrder ?? (await Order.findOne({ customer: customer._id }).sort({ createdAt: -1 }).populate('invoice', 'lineItems'));

  const storeName = settings?.storeName || 'CK Medical';
  const effectivePhone = helplinePhone?.trim() || settings?.contactPhone || null;
  const replyTo = settings?.contactEmail || null;
  const effectiveMeds = medicinesText?.trim() || extractMedicinesText(fallbackOrder, fallbackOrder?.invoice);
  const orderNumber = fallbackOrder?.orderNumber || 'Recent Order';
  const reorderUrl = fallbackOrder
    ? `${env.CLIENT_URL}/customer/requests/new?reorder=${fallbackOrder._id}`
    : `${env.CLIENT_URL}/customer/requests/new`;

  const deliveredDate = fallbackOrder ? getOrderDeliveredDate(fallbackOrder) : null;
  const daysSinceOrder = deliveredDate
    ? Math.max(1, Math.floor((Date.now() - new Date(deliveredDate).getTime()) / (24 * 60 * 60 * 1000)))
    : settings?.refillReminderDays ?? DEFAULT_REFILL_DAYS;

  return { customer, fallbackOrder, storeName, effectivePhone, replyTo, effectiveMeds, orderNumber, reorderUrl, daysSinceOrder };
}

/**
 * Allows Admin to send an immediate Refill Reminder Email + In-App Notification
 * to a specific customer from Customer Management.
 */
export async function sendCustomerRefillEmailNow(customerId, { medicinesText, helplinePhone, actor, req }) {
  const ctx = await loadCustomerRefillContext(customerId, { medicinesText, helplinePhone });
  if (!ctx.customer.email) {
    throw new AppError(422, 'NO_EMAIL', 'This customer does not have an email address. Use WhatsApp instead.');
  }

  await sendRefillReminderEmail({
    to: ctx.customer.email,
    fullName: ctx.customer.fullName,
    orderNumber: ctx.orderNumber,
    medicinesText: ctx.effectiveMeds,
    reorderUrl: ctx.reorderUrl,
    storeName: ctx.storeName,
    helplinePhone: ctx.effectivePhone,
    replyTo: ctx.replyTo,
    daysSinceOrder: ctx.daysSinceOrder,
  });

  await notify({
    to: ctx.customer._id,
    type: NOTIFICATION_TYPE.REFILL_REMINDER,
    title: 'Medicine Refill Reminder',
    message: `Reminder for ${ctx.effectiveMeds}. Tap "Request Medicines" to repeat your order.`,
    order: ctx.fallbackOrder?._id,
  });

  if (ctx.fallbackOrder && ctx.fallbackOrder.status === ORDER_STATUS.DELIVERED && !ctx.fallbackOrder.refillReminderSentAt) {
    ctx.fallbackOrder.refillReminderSentAt = new Date();
    await ctx.fallbackOrder.save();
  }

  await recordAudit({
    actor,
    action: AUDIT_ACTION.REFILL_REMINDER_SENT,
    entityType: 'User',
    entityId: ctx.customer._id,
    metadata: {
      customerId: ctx.customer.id,
      orderNumber: ctx.orderNumber,
      emailed: true,
      automatic: false,
    },
    req,
  });

  return {
    email: ctx.customer.email,
    customerName: ctx.customer.fullName,
    orderNumber: ctx.orderNumber,
  };
}

/**
 * Allows Admin to send an immediate WhatsApp Refill Reminder via Meta Cloud API.
 */
export async function sendCustomerRefillWhatsAppNow(customerId, { medicinesText, helplinePhone, actor, req }) {
  const ctx = await loadCustomerRefillContext(customerId, { medicinesText, helplinePhone });

  const waRes = await sendRefillWhatsAppTemplate({
    toPhone: ctx.customer.phone,
    customerName: ctx.customer.fullName,
    daysSinceOrder: ctx.daysSinceOrder,
    orderNumber: ctx.orderNumber,
    storeName: ctx.storeName,
    medicinesText: ctx.effectiveMeds,
    helplinePhone: ctx.effectivePhone,
  });

  await notify({
    to: ctx.customer._id,
    type: NOTIFICATION_TYPE.REFILL_REMINDER,
    title: 'Medicine Refill Reminder',
    message: `WhatsApp reminder sent for ${ctx.effectiveMeds}. Tap "Request Medicines" to repeat your order.`,
    order: ctx.fallbackOrder?._id,
  });

  if (ctx.fallbackOrder && ctx.fallbackOrder.status === ORDER_STATUS.DELIVERED) {
    const now = new Date();
    if (!ctx.fallbackOrder.refillReminderSentAt) ctx.fallbackOrder.refillReminderSentAt = now;
    ctx.fallbackOrder.refillWhatsappSentAt = now;
    ctx.fallbackOrder.refillWhatsappMessageId = waRes.messageId;
    await ctx.fallbackOrder.save();
  }

  await recordAudit({
    actor,
    action: AUDIT_ACTION.REFILL_REMINDER_SENT,
    entityType: 'User',
    entityId: ctx.customer._id,
    metadata: {
      customerId: ctx.customer.id,
      orderNumber: ctx.orderNumber,
      whatsappSent: true,
      automatic: false,
    },
    req,
  });

  return {
    phone: ctx.customer.phone,
    recipient: waRes.recipient,
    messageId: waRes.messageId,
    customerName: ctx.customer.fullName,
    orderNumber: ctx.orderNumber,
  };
}

async function runScheduledTick() {
  if (mongoose.connection.readyState !== 1) return;

  const settings = await StoreSettings.findOne().select('autoRefillEnabled refillReminderMinutes').lean();
  if (settings && settings.autoRefillEnabled === false) return;

  const isMinuteMode = Boolean(settings?.refillReminderMinutes && settings.refillReminderMinutes > 0);
  const nowMs = Date.now();
  if (!isMinuteMode && nowMs - lastDayModeCheckAt < FULL_DAY_MODE_INTERVAL_MS) {
    return;
  }

  lastDayModeCheckAt = nowMs;
  await processDueRefillReminders();
}

export function startRefillScheduler() {
  if (env.NODE_ENV === 'test' || startupTimer || intervalTimer) return;

  startupTimer = setTimeout(() => {
    lastDayModeCheckAt = Date.now();
    processDueRefillReminders().catch((err) => {
      console.error('[RefillScheduler] Startup check error:', err.message);
    });
  }, STARTUP_DELAY_MS);
  startupTimer.unref();

  intervalTimer = setInterval(() => {
    runScheduledTick().catch((err) => {
      console.error('[RefillScheduler] Periodic check error:', err.message);
    });
  }, TICK_INTERVAL_MS);
  intervalTimer.unref();

  console.log('Refill scheduler active: checking due refill reminders automatically.');
}

export function stopRefillScheduler() {
  if (startupTimer) {
    clearTimeout(startupTimer);
    startupTimer = null;
  }
  if (intervalTimer) {
    clearInterval(intervalTimer);
    intervalTimer = null;
  }
}
