import './helpers/testEnv.js';
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { AUDIT_ACTION, NOTIFICATION_TYPE, ORDER_STATUS, ROLES } from '../src/config/constants.js';
import { AuditLog, Notification, Order, StoreSettings } from '../src/models/index.js';
import { processDueRefillReminders } from '../src/services/refillScheduler.service.js';
import { createUser, loginAs, sampleAddress, startTestServer } from './helpers/testServer.js';

describe('Automatic 25-day refill reminders', () => {
  let server;
  let baseUrl;
  let adminClient;

  before(async () => {
    server = await startTestServer();
    baseUrl = server.baseUrl;
    ({ client: adminClient } = await loginAs(baseUrl, ROLES.ADMIN));
  });

  after(() => server.stop());

  it('persists auto-refill settings via /api/admin/settings', async () => {
    const saveRes = await adminClient.post('/api/admin/settings', {
      storeName: 'CK Medical Test',
      contactPhone: '9023134390',
      contactEmail: '18rushipatel@gmail.com',
      autoRefillEnabled: true,
      autoRefillEmailEnabled: true,
      autoRefillWhatsappEnabled: true,
      refillReminderDays: 25,
      refillReminderMinutes: 5,
    });
    assert.equal(saveRes.status, 200);
    assert.equal(saveRes.body.data.contactPhone, '9023134390');
    assert.equal(saveRes.body.data.contactEmail, '18rushipatel@gmail.com');
    assert.equal(saveRes.body.data.autoRefillEnabled, true);
    assert.equal(saveRes.body.data.autoRefillEmailEnabled, true);
    assert.equal(saveRes.body.data.autoRefillWhatsappEnabled, true);
    assert.equal(saveRes.body.data.refillReminderDays, 25);
    assert.equal(saveRes.body.data.refillReminderMinutes, 5);
    assert.equal(typeof saveRes.body.data.isWhatsAppConfigured, 'boolean');

    // Clear minute override back to days mode for the 25-day test below
    const clearMinRes = await adminClient.post('/api/admin/settings', {
      refillReminderMinutes: null,
    });
    assert.equal(clearMinRes.status, 200);
    assert.equal(clearMinRes.body.data.refillReminderMinutes, null);

    const getRes = await adminClient.get('/api/admin/settings');
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.data.autoRefillEnabled, true);
    assert.equal(getRes.body.data.refillReminderDays, 25);
  });

  it('sends automatic reminder only for overdue latest delivered orders and never duplicates', async () => {
    const dueCustomer = await createUser(ROLES.CUSTOMER, {
      fullName: 'Overdue Customer',
      phone: '9111111101',
      email: 'overdue@example.com',
    });

    const recentCustomer = await createUser(ROLES.CUSTOMER, {
      fullName: 'Recent Customer',
      phone: '9111111102',
      email: 'recent@example.com',
    });

    const reorderedCustomer = await createUser(ROLES.CUSTOMER, {
      fullName: 'Reordered Customer',
      phone: '9111111103',
      email: 'reordered@example.com',
    });

    const now = new Date();
    const twentySixDaysAgo = new Date(now.getTime() - 26 * 24 * 60 * 60 * 1000);
    const fiveDaysAgo = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);

    // 1. Due customer: latest order is DELIVERED 26 days ago
    const dueOrder = await Order.create({
      orderNumber: 'ORD-REFILL-001',
      customer: dueCustomer._id,
      addressSnapshot: sampleAddress,
      requestedItems: [{ description: 'Dolo 650mg', quantity: 10 }],
      status: ORDER_STATUS.DELIVERED,
      deliveredAt: twentySixDaysAgo,
      createdAt: twentySixDaysAgo,
    });

    // 2. Recent customer: DELIVERED 5 days ago (not due yet)
    await Order.create({
      orderNumber: 'ORD-REFILL-002',
      customer: recentCustomer._id,
      addressSnapshot: sampleAddress,
      requestedItems: [{ description: 'Cetirizine 10mg', quantity: 10 }],
      status: ORDER_STATUS.DELIVERED,
      deliveredAt: fiveDaysAgo,
      createdAt: fiveDaysAgo,
    });

    // 3. Reordered customer: had an old delivered order, then placed a new order 5 days ago
    await Order.create({
      orderNumber: 'ORD-REFILL-003',
      customer: reorderedCustomer._id,
      addressSnapshot: sampleAddress,
      requestedItems: [{ description: 'Metformin 500mg', quantity: 30 }],
      status: ORDER_STATUS.DELIVERED,
      deliveredAt: twentySixDaysAgo,
      createdAt: twentySixDaysAgo,
    });
    await Order.create({
      orderNumber: 'ORD-REFILL-004',
      customer: reorderedCustomer._id,
      addressSnapshot: sampleAddress,
      requestedItems: [{ description: 'Metformin 500mg', quantity: 30 }],
      status: ORDER_STATUS.PENDING_ADMIN_REVIEW,
      createdAt: fiveDaysAgo,
    });

    // Check listCustomers shows dueCustomer as isRefillDue = true
    const listBefore = await adminClient.get('/api/admin/customers');
    assert.equal(listBefore.status, 200);
    const dueRow = listBefore.body.data.find((c) => c.id === dueCustomer.id);
    const recentRow = listBefore.body.data.find((c) => c.id === recentCustomer.id);
    const reorderedRow = listBefore.body.data.find((c) => c.id === reorderedCustomer.id);
    assert.equal(dueRow.isRefillDue, true);
    assert.equal(recentRow.isRefillDue, false);
    assert.equal(reorderedRow.isRefillDue, false);

    // Run automatic scheduler
    const firstRun = await processDueRefillReminders({ now });
    assert.equal(firstRun.skipped, false);
    assert.equal(firstRun.sentCount, 1);
    assert.equal(firstRun.emailedCount, 1);
    assert.equal(firstRun.notifiedCount, 1);

    const updatedDueOrder = await Order.findById(dueOrder._id);
    assert.ok(updatedDueOrder.refillReminderSentAt);

    const notifications = await Notification.find({
      recipient: dueCustomer._id,
      type: NOTIFICATION_TYPE.REFILL_REMINDER,
    });
    assert.equal(notifications.length, 1);

    const audits = await AuditLog.find({
      action: AUDIT_ACTION.REFILL_REMINDER_SENT,
      entityId: dueOrder._id,
    });
    assert.equal(audits.length, 1);

    // Second run must be idempotent (0 sent)
    const secondRun = await processDueRefillReminders({ now });
    assert.equal(secondRun.sentCount, 0);

    // Endpoint trigger check + manual email send
    const checkEndpoint = await adminClient.post('/api/admin/customers/refill-check');
    assert.equal(checkEndpoint.status, 200);
    assert.equal(checkEndpoint.body.data.sentCount, 0);

    const manualEmailRes = await adminClient.post(`/api/admin/customers/${dueCustomer.id}/refill-email`, {
      medicinesText: 'Dolo 650mg – 10 Tablets',
    });
    assert.equal(manualEmailRes.status, 200);
    assert.equal(manualEmailRes.body.data.email, 'overdue@example.com');

    // Customer without email returns 422 NO_EMAIL on manual email route
    const noEmailCustomer = await createUser(ROLES.CUSTOMER, {
      fullName: 'Phone Only Customer',
      phone: '9111111104',
      email: undefined,
    });
    const noEmailRes = await adminClient.post(`/api/admin/customers/${noEmailCustomer.id}/refill-email`, {});
    assert.equal(noEmailRes.status, 422);
    assert.equal(noEmailRes.body.error.code, 'NO_EMAIL');

    // When disabled in settings, automatic run skips
    await StoreSettings.findOneAndUpdate({}, { $set: { autoRefillEnabled: false } }, { upsert: true });
    const disabledRun = await processDueRefillReminders({ now });
    assert.equal(disabledRun.skipped, true);
    assert.equal(disabledRun.reason, 'disabled');
  });

  it('automatically dispatches Meta WhatsApp Cloud API refills and handles reply webhooks', async () => {
    const originalFetch = globalThis.fetch;
    const prevToken = process.env.WHATSAPP_ACCESS_TOKEN;
    const prevPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const prevVerify = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;

    const sentPayloads = [];
    globalThis.fetch = async (url, init) => {
      if (String(url).startsWith('https://graph.facebook.com/')) {
        sentPayloads.push({ url: String(url), body: JSON.parse(init.body) });
        return new Response(JSON.stringify({ messages: [{ id: 'wamid.test123' }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return originalFetch(url, init);
    };

    process.env.WHATSAPP_ACCESS_TOKEN = 'test-meta-token';
    process.env.WHATSAPP_PHONE_NUMBER_ID = '1234567890';
    process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN = 'verify-token-xyz';

    try {
      await StoreSettings.findOneAndUpdate(
        {},
        { $set: { autoRefillEnabled: true, autoRefillWhatsappEnabled: true, refillReminderDays: 25 } },
        { upsert: true },
      );

      const waCustomer = await createUser(ROLES.CUSTOMER, {
        fullName: 'WhatsApp Only Customer',
        phone: '9023134390',
        email: undefined,
      });

      const twentySixDaysAgo = new Date(Date.now() - 26 * 24 * 60 * 60 * 1000);
      const waOrder = await Order.create({
        orderNumber: 'ORD-WA-001',
        customer: waCustomer._id,
        addressSnapshot: sampleAddress,
        requestedItems: [{ description: 'Telma 40\nStrip', quantity: 1 }],
        status: ORDER_STATUS.DELIVERED,
        deliveredAt: twentySixDaysAgo,
        createdAt: twentySixDaysAgo,
      });

      const autoRun = await processDueRefillReminders();
      assert.equal(autoRun.skipped, false);
      assert.equal(autoRun.whatsappConfigured, true);
      assert.equal(autoRun.whatsappCount, 1);
      assert.equal(sentPayloads.length, 1);
      assert.equal(sentPayloads[0].body.to, '919023134390');
      assert.equal(sentPayloads[0].body.template.components[0].parameters[4].text, 'Telma 40, Strip (x1)');

      const updatedOrder = await Order.findById(waOrder._id);
      assert.equal(updatedOrder.refillWhatsappMessageId, 'wamid.test123');
      assert.ok(updatedOrder.refillWhatsappSentAt);

      // Manual Admin WhatsApp API trigger
      const manualWaRes = await adminClient.post(`/api/admin/customers/${waCustomer.id}/refill-whatsapp`, {
        medicinesText: 'Telma 40 - 1 Strip',
      });
      assert.equal(manualWaRes.status, 200);
      assert.equal(manualWaRes.body.data.messageId, 'wamid.test123');

      // Webhook GET challenge + incoming YES reply notification
      const verifyRes = await fetch(
        `${baseUrl}/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=verify-token-xyz&hub.challenge=12345`,
      );
      assert.equal(verifyRes.status, 200);
      assert.equal(await verifyRes.text(), '12345');

      const incomingRes = await fetch(`${baseUrl}/api/webhooks/whatsapp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entry: [
            {
              changes: [
                {
                  value: {
                    messages: [{ from: '919023134390', text: { body: 'YES please repeat my medicines' } }],
                  },
                },
              ],
            },
          ],
        }),
      });
      assert.equal(incomingRes.status, 200);

      const adminAlerts = await Notification.find({ title: 'WhatsApp Refill Reply' });
      assert.equal(adminAlerts.length, 1);
      assert.match(adminAlerts[0].message, /WhatsApp Only Customer/);
    } finally {
      globalThis.fetch = originalFetch;
      if (prevToken === undefined) delete process.env.WHATSAPP_ACCESS_TOKEN;
      else process.env.WHATSAPP_ACCESS_TOKEN = prevToken;
      if (prevPhoneId === undefined) delete process.env.WHATSAPP_PHONE_NUMBER_ID;
      else process.env.WHATSAPP_PHONE_NUMBER_ID = prevPhoneId;
      if (prevVerify === undefined) delete process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;
      else process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN = prevVerify;
    }
  });

  it('supports 5-minute interval testing mode cleanly', async () => {
    await Order.deleteMany({});
    await StoreSettings.findOneAndUpdate(
      {},
      { $set: { autoRefillEnabled: true, autoRefillEmailEnabled: true, refillReminderMinutes: 5 } },
      { upsert: true },
    );

    const overdueFiveMinCustomer = await createUser(ROLES.CUSTOMER, {
      fullName: 'Five Min Customer',
      phone: '9111111199',
      email: 'fivemin@example.com',
    });
    const freshTwoMinCustomer = await createUser(ROLES.CUSTOMER, {
      fullName: 'Two Min Customer',
      phone: '9111111198',
      email: 'twomin@example.com',
    });

    const sixMinAgo = new Date(Date.now() - 6 * 60 * 1000);
    const twoMinAgo = new Date(Date.now() - 2 * 60 * 1000);

    const dueOrder = await Order.create({
      orderNumber: 'ORD-5MIN-001',
      customer: overdueFiveMinCustomer._id,
      addressSnapshot: sampleAddress,
      requestedItems: [{ description: 'Azithral 500', quantity: 5 }],
      status: ORDER_STATUS.DELIVERED,
      deliveredAt: sixMinAgo,
      createdAt: sixMinAgo,
    });

    const freshOrder = await Order.create({
      orderNumber: 'ORD-2MIN-001',
      customer: freshTwoMinCustomer._id,
      addressSnapshot: sampleAddress,
      requestedItems: [{ description: 'Dolo 650', quantity: 10 }],
      status: ORDER_STATUS.DELIVERED,
      deliveredAt: twoMinAgo,
      createdAt: twoMinAgo,
    });

    const res = await processDueRefillReminders();
    assert.equal(res.skipped, false);
    assert.equal(res.reminderMinutes, 5);
    assert.equal(res.sentCount, 1);
    assert.equal(res.emailedCount, 1);

    const savedDue = await Order.findById(dueOrder._id);
    const savedFresh = await Order.findById(freshOrder._id);
    assert.ok(savedDue.refillReminderSentAt);
    assert.equal(savedFresh.refillReminderSentAt, undefined);
  });

  it('sends live WhatsApp order updates (Bill Ready & Out for Delivery) and creates 1-tap webhook reorders without duplicates', async () => {
    const originalFetch = globalThis.fetch;
    const prevToken = process.env.WHATSAPP_ACCESS_TOKEN;
    const prevPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;

    const sentMessages = [];
    globalThis.fetch = async (url, init) => {
      if (String(url).startsWith('https://graph.facebook.com/')) {
        sentMessages.push(JSON.parse(init.body));
        return new Response(JSON.stringify({ messages: [{ id: `wamid.live.${sentMessages.length}` }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return originalFetch(url, init);
    };

    process.env.WHATSAPP_ACCESS_TOKEN = 'test-meta-token';
    process.env.WHATSAPP_PHONE_NUMBER_ID = '1234567890';

    try {
      await Order.deleteMany({});
      await StoreSettings.findOneAndUpdate(
        {},
        { $set: { storeName: 'CK Medical Test', orderWhatsappUpdatesEnabled: true } },
        { upsert: true },
      );

      const { client: customerClient, user: customer } = await loginAs(baseUrl, ROLES.CUSTOMER, {
        fullName: 'Live WA Customer',
        phone: '9023134395',
      });
      const { client: riderClient, user: rider } = await loginAs(baseUrl, ROLES.RIDER, {
        fullName: 'Live WA Rider',
      });

      const orderRes = await customerClient.post('/api/customers/me/orders', {
        addressId: customer.addresses[0].id,
        requestedItems: [{ description: 'Pan 40', quantity: 1 }],
      });
      assert.equal(orderRes.status, 201);
      const orderId = orderRes.body.data.orderId;

      assert.equal((await adminClient.post(`/api/admin/orders/${orderId}/start-review`)).status, 200);
      assert.equal(
        (
          await adminClient.post(`/api/admin/orders/${orderId}/invoices/draft`, {
            lineItems: [{ description: 'Pan 40', quantity: 1, unitPricePaise: 8500 }],
            deliveryChargePaise: 2000,
          })
        ).status,
        200,
      );

      // 1. Send Bill -> triggers order_bill_ready WhatsApp template
      const sendRes = await adminClient.post(`/api/admin/orders/${orderId}/invoices/send`);
      assert.equal(sendRes.status, 200);
      assert.ok(sentMessages.some((m) => m.type === 'template' && m.template?.name === 'order_bill_ready'));

      // 2. Assign rider & start delivery -> triggers order_out_for_delivery WhatsApp template
      const assignRes = await adminClient.post(`/api/admin/orders/${orderId}/assign-rider`, {
        riderId: rider.id,
      });
      assert.equal(assignRes.status, 200);
      const deliveryId = assignRes.body.data.deliveryId;

      const startRes = await riderClient.post(`/api/riders/me/deliveries/${deliveryId}/action`, {
        action: 'start',
      });
      assert.equal(startRes.status, 200);
      assert.ok(sentMessages.some((m) => m.type === 'template' && m.template?.name === 'order_out_for_delivery'));

      // Mark order delivered so 1-tap WhatsApp reorder can repeat it
      await Order.updateOne({ _id: orderId }, { $set: { status: ORDER_STATUS.DELIVERED, deliveredAt: new Date() } });

      // 3. Incoming WhatsApp "REORDER" webhook creates 1 new PENDING_ADMIN_REVIEW order & confirms on WhatsApp
      const webhookPayload = {
        entry: [
          {
            changes: [
              {
                value: {
                  messages: [{ from: `91${customer.phone}`, text: { body: 'REORDER' } }],
                },
              },
            ],
          },
        ],
      };

      const reorderRes1 = await fetch(`${baseUrl}/api/webhooks/whatsapp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(webhookPayload),
      });
      assert.equal(reorderRes1.status, 200);

      // Duplicate webhook retry should not create a second order
      const reorderRes2 = await fetch(`${baseUrl}/api/webhooks/whatsapp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(webhookPayload),
      });
      assert.equal(reorderRes2.status, 200);

      const pendingReorders = await Order.find({
        customer: customer._id,
        status: ORDER_STATUS.PENDING_ADMIN_REVIEW,
      });
      assert.equal(pendingReorders.length, 1);
      assert.ok(sentMessages.some((m) => m.type === 'text' && /reorder/i.test(m.text?.body || '')));
    } finally {
      globalThis.fetch = originalFetch;
      if (prevToken === undefined) delete process.env.WHATSAPP_ACCESS_TOKEN;
      else process.env.WHATSAPP_ACCESS_TOKEN = prevToken;
      if (prevPhoneId === undefined) delete process.env.WHATSAPP_PHONE_NUMBER_ID;
      else process.env.WHATSAPP_PHONE_NUMBER_ID = prevPhoneId;
    }
  });
});
