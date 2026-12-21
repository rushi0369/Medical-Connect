import crypto from 'node:crypto';
import { Router } from 'express';
import { NOTIFICATION_TYPE, ORDER_STATUS, ROLES } from '../config/constants.js';
import { env } from '../config/env.js';
import { Order, StoreSettings, User } from '../models/index.js';
import { notify } from '../services/notification.service.js';
import { reorder } from '../services/order.service.js';
import { isWhatsAppConfigured, sendWhatsAppTextReply } from '../services/whatsapp.service.js';

const router = Router();
const REORDER_DEDUP_WINDOW_MS = 10 * 60 * 1000;

function isReorderTrigger(msg) {
  const buttonPayload = String(msg?.button?.payload || msg?.interactive?.button_reply?.id || '')
    .trim()
    .toUpperCase();
  if (buttonPayload === 'REORDER' || buttonPayload === 'REPEAT_ORDER') return true;

  const normalizedText = String(msg?.text?.body || msg?.button?.text || '')
    .trim()
    .toUpperCase()
    .replace(/[!.,?]+$/g, '');

  return ['1', 'REORDER', 'REPEAT', 'REPEAT ORDER', 'YES', 'REORDER NOW'].includes(normalizedText);
}

function verifyMetaSignature(req) {
  const secret = process.env.WHATSAPP_APP_SECRET || env.WHATSAPP_APP_SECRET;
  if (!secret) return true;

  const signature = req.get('x-hub-signature-256') || '';
  if (!signature.startsWith('sha256=') || !req.rawBody) return false;

  const expected = `sha256=${crypto.createHmac('sha256', secret).update(req.rawBody).digest('hex')}`;
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  return sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);
}

router.get('/whatsapp', (req, res) => {
  const verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && verifyToken && token === verifyToken) {
    return res.status(200).send(String(challenge ?? ''));
  }
  return res.sendStatus(403);
});

router.post('/whatsapp', async (req, res) => {
  if (!verifyMetaSignature(req)) {
    return res.sendStatus(403);
  }

  try {
    const entries = Array.isArray(req.body?.entry) ? req.body.entry : [];
    for (const entry of entries) {
      const changes = Array.isArray(entry?.changes) ? entry.changes : [];
      for (const change of changes) {
        const messages = Array.isArray(change?.value?.messages) ? change.value.messages : [];
        for (const msg of messages) {
          const fromDigits = String(msg?.from || '').replace(/\D/g, '');
          const localPhone = fromDigits.length > 10 ? fromDigits.slice(-10) : fromDigits;
          const textBody = msg?.text?.body || msg?.button?.text || msg?.interactive?.button_reply?.title || '';
          if (!localPhone || !textBody) continue;

          const customer = await User.findOne({ phone: localPhone, role: ROLES.CUSTOMER, isActive: true });

          if (customer && isReorderTrigger(msg)) {
            const recentWhatsappOrder = await Order.findOne({
              customer: customer._id,
              status: ORDER_STATUS.PENDING_ADMIN_REVIEW,
              createdAt: { $gte: new Date(Date.now() - REORDER_DEDUP_WINDOW_MS) },
              'statusHistory.note': /WhatsApp/i,
            });

            if (recentWhatsappOrder) {
              continue;
            }

            const lastOrder = await Order.findOne({
              customer: customer._id,
              status: { $in: [ORDER_STATUS.DELIVERED, ORDER_STATUS.CANCELLED] },
            }).sort({ createdAt: -1 });

            if (lastOrder) {
              const newOrder = await reorder(lastOrder.id, customer, req);
              await Order.updateOne(
                { _id: newOrder._id },
                {
                  $set: {
                    'statusHistory.0.note': `WhatsApp 1-tap reorder of ${lastOrder.orderNumber}`,
                  },
                },
              );

              await notify({
                to: customer._id,
                type: NOTIFICATION_TYPE.NEW_ORDER,
                title: `WhatsApp Reorder Placed (${newOrder.orderNumber})`,
                message: `Your 1-tap WhatsApp reorder from ${lastOrder.orderNumber} was received and is under review.`,
                order: newOrder,
              });

              if (isWhatsAppConfigured()) {
                const settings = await StoreSettings.findOne().select('storeName').lean();
                const storeName = settings?.storeName || 'CK Medical';
                sendWhatsAppTextReply({
                  toPhone: customer.phone,
                  body: `Thank you ${customer.fullName}! Your reorder (${newOrder.orderNumber}) from ${lastOrder.orderNumber} has been placed with ${storeName}. We will send your bill shortly.`,
                }).catch((err) => {
                  console.warn('[WhatsAppWebhook] Could not send reorder confirmation reply:', err.message);
                });
              }
              continue;
            }
          }

          const senderLabel = customer ? `${customer.fullName} (${customer.phone})` : fromDigits;
          await notify({
            to: 'admins',
            type: NOTIFICATION_TYPE.REFILL_REMINDER,
            title: 'WhatsApp Refill Reply',
            message: `${senderLabel} replied on WhatsApp: "${textBody.slice(0, 200)}"`,
          });
        }
      }
    }
  } catch (err) {
    console.error('[WhatsAppWebhook] Error handling webhook event:', err.message);
  }

  return res.sendStatus(200);
});

export default router;
