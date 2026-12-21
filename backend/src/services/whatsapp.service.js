import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

function readConfig() {
  return {
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN || env.WHATSAPP_ACCESS_TOKEN || '',
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || env.WHATSAPP_PHONE_NUMBER_ID || '',
    apiVersion: process.env.WHATSAPP_API_VERSION || env.WHATSAPP_API_VERSION || 'v21.0',
    templateName: process.env.WHATSAPP_REFILL_TEMPLATE_NAME || env.WHATSAPP_REFILL_TEMPLATE_NAME || 'medicine_refill_reminder',
    orderBillTemplateName:
      process.env.WHATSAPP_ORDER_BILL_TEMPLATE_NAME || env.WHATSAPP_ORDER_BILL_TEMPLATE_NAME || 'order_bill_ready',
    orderDeliveryTemplateName:
      process.env.WHATSAPP_ORDER_DELIVERY_TEMPLATE_NAME ||
      env.WHATSAPP_ORDER_DELIVERY_TEMPLATE_NAME ||
      'order_out_for_delivery',
    templateLang: process.env.WHATSAPP_REFILL_TEMPLATE_LANG || env.WHATSAPP_REFILL_TEMPLATE_LANG || 'en',
  };
}

export function isWhatsAppConfigured() {
  const { accessToken, phoneNumberId } = readConfig();
  return Boolean(accessToken && phoneNumberId);
}

export function normalizeWhatsAppPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (/^[6-9]\d{9}$/.test(digits)) return `91${digits}`;
  if (/^0[6-9]\d{9}$/.test(digits)) return `91${digits.slice(1)}`;
  if (/^91[6-9]\d{9}$/.test(digits)) return digits;
  return digits.length >= 10 ? digits : null;
}

/** Meta template parameters forbid newlines, tabs, and 4+ consecutive spaces. */
function sanitizeParam(value, maxLen = 200) {
  const cleaned = String(value ?? '')
    .replace(/[\r\n\t]+/g, ', ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!cleaned) return '-';
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 3)}...` : cleaned;
}

async function postWhatsAppMessage(payload) {
  const config = readConfig();
  if (!config.accessToken || !config.phoneNumberId) {
    throw new AppError(
      503,
      'WHATSAPP_NOT_CONFIGURED',
      'Meta WhatsApp Cloud API is not configured. Set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID.',
    );
  }

  const endpoint = `https://graph.facebook.com/${config.apiVersion}/${config.phoneNumberId}/messages`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const metaMessage = data?.error?.message || `WhatsApp API failed with status ${response.status}`;
    throw new AppError(502, 'WHATSAPP_DELIVERY_FAILED', metaMessage);
  }

  return data;
}

async function sendWhatsAppTemplate({ toPhone, templateName, templateLang, parameters }) {
  const config = readConfig();
  const recipient = normalizeWhatsAppPhone(toPhone);
  if (!recipient) {
    throw new AppError(422, 'INVALID_PHONE', 'Customer phone number is not valid for WhatsApp.');
  }

  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: recipient,
    type: 'template',
    template: {
      name: templateName,
      language: { code: templateLang || config.templateLang },
      components: [
        {
          type: 'body',
          parameters: parameters.map((text) => ({ type: 'text', text })),
        },
      ],
    },
  };

  const data = await postWhatsAppMessage(payload);
  return {
    messageId: data?.messages?.[0]?.id ?? null,
    recipient,
  };
}

/**
 * Sends a pre-approved Meta WhatsApp Business Cloud API Utility template
 * for a 25-day medicine refill reminder.
 */
export async function sendRefillWhatsAppTemplate({
  toPhone,
  customerName,
  daysSinceOrder = 25,
  orderNumber = 'Recent Order',
  storeName = 'CK Medical',
  medicinesText = 'Your regular medicines',
  helplinePhone,
}) {
  const config = readConfig();
  return sendWhatsAppTemplate({
    toPhone,
    templateName: config.templateName,
    parameters: [
      sanitizeParam(customerName || 'Customer', 80),
      sanitizeParam(String(daysSinceOrder), 12),
      sanitizeParam(orderNumber, 40),
      sanitizeParam(storeName, 80),
      sanitizeParam(medicinesText, 240),
      sanitizeParam(helplinePhone || storeName, 40),
    ],
  });
}

/**
 * Sends a live WhatsApp update when the store sends a customer's bill.
 */
export async function sendOrderBillWhatsAppTemplate({
  toPhone,
  customerName,
  orderNumber,
  totalAmountText,
  storeName = 'CK Medical',
  helplinePhone,
}) {
  const config = readConfig();
  return sendWhatsAppTemplate({
    toPhone,
    templateName: config.orderBillTemplateName,
    parameters: [
      sanitizeParam(customerName || 'Customer', 80),
      sanitizeParam(orderNumber, 40),
      sanitizeParam(totalAmountText, 40),
      sanitizeParam(storeName, 80),
      sanitizeParam(helplinePhone || storeName, 40),
    ],
  });
}

/**
 * Sends a live WhatsApp update when a delivery rider starts delivery.
 */
export async function sendOrderOutForDeliveryWhatsAppTemplate({
  toPhone,
  customerName,
  orderNumber,
  riderName,
  riderPhone,
  storeName = 'CK Medical',
}) {
  const config = readConfig();
  return sendWhatsAppTemplate({
    toPhone,
    templateName: config.orderDeliveryTemplateName,
    parameters: [
      sanitizeParam(customerName || 'Customer', 80),
      sanitizeParam(orderNumber, 40),
      sanitizeParam(riderName || 'Delivery Rider', 80),
      sanitizeParam(riderPhone || storeName, 30),
      sanitizeParam(storeName, 80),
    ],
  });
}

/**
 * Sends a plain text reply inside the active 24-hour customer service window
 * opened by an incoming WhatsApp webhook message.
 */
export async function sendWhatsAppTextReply({ toPhone, body }) {
  const recipient = normalizeWhatsAppPhone(toPhone);
  if (!recipient) return null;

  const data = await postWhatsAppMessage({
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: recipient,
    type: 'text',
    text: { body: String(body || '').slice(0, 1024) },
  });

  return {
    messageId: data?.messages?.[0]?.id ?? null,
    recipient,
  };
}
