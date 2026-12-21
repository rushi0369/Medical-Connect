import { z } from 'zod';
import { addressSchema, objectIdSchema, optionalShortText } from './common.js';

export const saveReviewNotesSchema = z.object({
  adminRemarks: optionalShortText(500),
  requestedItems: z
    .array(
      z.object({
        id: objectIdSchema,
        isUnavailable: z.boolean(),
        alternativeNote: optionalShortText(200),
      }),
    )
    .optional(),
});

export const invoiceLineItemSchema = z.object({
  description: z.string().trim().min(1, 'Enter the medicine description.').max(200),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1.').default(1),
  unitPricePaise: z.coerce.number().int().min(0, 'Unit price cannot be negative.').default(0),
  isSubstitute: z.boolean().optional().default(false),
  substituteFor: optionalShortText(200),
});

export const saveInvoiceDraftSchema = z.object({
  lineItems: z.array(invoiceLineItemSchema).min(1, 'Add at least one medicine item to the bill.'),
  discountPaise: z.coerce.number().int().min(0).default(0),
  taxPaise: z.coerce.number().int().min(0).default(0),
  deliveryChargePaise: z.coerce.number().int().min(0).default(0),
  deliveryDistanceKm: z.coerce.number().min(0).nullable().optional(),
  deliveryDurationMinutes: z.coerce.number().min(0).nullable().optional(),
  isDeliveryChargeOverridden: z.boolean().optional().default(false),
  remarks: optionalShortText(500),
});

export const approveInvoiceSchema = z.object({
  paymentMethod: z.enum(['UPI', 'CASH']),
  acceptSubstitutes: z.boolean().optional(),
});

export const rejectInvoiceSchema = z.object({
  reason: z.string().trim().min(3, 'Please provide a reason for rejecting the bill.').max(300),
});

export const adminOrderListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: optionalShortText(50),
  search: optionalShortText(100),
  sort: z
    .enum([
      'newest',
      'oldest',
      'order_asc',
      'order_desc',
      'customer_asc',
      'customer_desc',
      'location_asc',
      'location_desc',
      'amount_desc',
      'amount_asc',
      'status_asc',
      'status_desc',
    ])
    .default('newest'),
});

export const adminCustomerListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: optionalShortText(100),
  filter: z.enum(['all', 'active', 'refill_due', 'reminded', 'inactive']).default('all'),
  sort: z
    .enum([
      'newest',
      'oldest',
      'name_asc',
      'name_desc',
      'orders_desc',
      'orders_asc',
      'last_order_desc',
      'last_order_asc',
      'location_asc',
      'location_desc',
      'status_asc',
      'status_desc',
    ])
    .default('newest'),
});

export const updateCustomerSchema = z.object({
  fullName: z.string().trim().min(1, 'Name cannot be empty.').max(100).optional(),
  phone: z.string().trim().regex(/^[0-9]{10}$/, 'Mobile number must be exactly 10 digits.').optional(),
  email: z.string().trim().email('Invalid email address.').optional().nullable(),
  isActive: z.boolean().optional(),
});

export const saveStoreSettingsSchema = z.object({
  storeName: z.string().trim().min(1).max(120).optional(),
  contactPhone: optionalShortText(20),
  contactEmail: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
    z.string().trim().email('Invalid shop email address.').max(254).nullable().optional(),
  ),
  upiId: optionalShortText(100),
  address: z.preprocess((val) => {
    if (typeof val === 'string') {
      try {
        return JSON.parse(val);
      } catch {
        return undefined;
      }
    }
    return val;
  }, addressSchema.optional()),
  autoRefillEnabled: z
    .preprocess((val) => (val === 'true' ? true : val === 'false' ? false : val), z.boolean())
    .optional(),
  autoRefillEmailEnabled: z
    .preprocess((val) => (val === 'true' ? true : val === 'false' ? false : val), z.boolean())
    .optional(),
  autoRefillWhatsappEnabled: z
    .preprocess((val) => (val === 'true' ? true : val === 'false' ? false : val), z.boolean())
    .optional(),
  orderWhatsappUpdatesEnabled: z
    .preprocess((val) => (val === 'true' ? true : val === 'false' ? false : val), z.boolean())
    .optional(),
  refillReminderDays: z.coerce.number().int().min(1).max(365).optional(),
  refillReminderMinutes: z
    .preprocess(
      (val) => (val === '' || val === 'null' || val === undefined ? null : val),
      z.coerce.number().int().min(1).max(1440).nullable(),
    )
    .optional(),
});

export const sendRefillEmailSchema = z.object({
  medicinesText: optionalShortText(500),
  helplinePhone: optionalShortText(20),
});

export const deliveryPricingTierSchema = z.object({
  minKm: z.coerce.number().min(0),
  maxKm: z.coerce.number().min(0).nullable().optional(),
  chargePaise: z.coerce.number().int().min(0).nullable().optional(),
});

export const saveDeliveryPricingSchema = z.object({
  tiers: z.array(deliveryPricingTierSchema).min(1, 'At least one delivery pricing tier is required.'),
});

export const adminPaymentListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: optionalShortText(50),
  method: optionalShortText(50),
  settlement: optionalShortText(50),
  riderId: optionalShortText(50),
});

export const settleCashSchema = z.object({
  paymentIds: z.array(objectIdSchema).min(1, 'Select at least one payment to settle.'),
});

export const refundPaymentSchema = z.object({
  reference: optionalShortText(100),
});

export const reportsQuerySchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
  groupBy: z.enum(['hour', 'day', 'week', 'month']).default('day'),
});

export const bulkOrderIdsSchema = z.object({
  orderIds: z.array(objectIdSchema).min(1, 'Select at least one order.'),
});

export const bulkInvoiceIdsSchema = z.object({
  invoiceIds: z.array(objectIdSchema).min(1, 'Select at least one invoice.'),
});

export const bulkCustomerIdsSchema = z.object({
  customerIds: z.array(objectIdSchema).min(1, 'Select at least one customer.'),
});

export const bulkDeliveryIdsSchema = z.object({
  deliveryIds: z.array(objectIdSchema).min(1, 'Select at least one delivery.'),
});

export const bulkPaymentIdsSchema = z.object({
  paymentIds: z.array(objectIdSchema).min(1, 'Select at least one payment.'),
});

export const purgeOrdersSchema = z.object({
  days: z.coerce.number().int().min(1).max(3650).default(30),
  scope: z.enum(['ALL', 'COMPLETED', 'CANCELLED', 'DELIVERED']).default('ALL'),
});

export const updatePaymentSchema = z.object({
  status: z.enum(['UNPAID', 'PENDING', 'PAID', 'CASH_COLLECTED', 'SETTLED', 'REFUND_PENDING', 'REFUNDED']).optional(),
  method: z.enum(['UPI', 'CASH']).optional(),
  amountPaise: z.coerce.number().int().min(0, 'Amount cannot be negative.').optional(),
  paymentReference: optionalShortText(120),
  settlementStatus: z.enum(['NOT_APPLICABLE', 'PENDING', 'SETTLED']).optional(),
});
