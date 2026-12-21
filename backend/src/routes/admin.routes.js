import { Router } from 'express';
import multer from 'multer';
import { ROLES } from '../config/constants.js';
import * as admin from '../controllers/admin.controller.js';
import { requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  adminCustomerListQuerySchema,
  adminOrderListQuerySchema,
  adminPaymentListQuerySchema,
  bulkCustomerIdsSchema,
  bulkDeliveryIdsSchema,
  bulkInvoiceIdsSchema,
  bulkOrderIdsSchema,
  bulkPaymentIdsSchema,
  purgeOrdersSchema,
  refundPaymentSchema,
  reportsQuerySchema,
  saveDeliveryPricingSchema,
  saveInvoiceDraftSchema,
  saveReviewNotesSchema,
  saveStoreSettingsSchema,
  sendRefillEmailSchema,
  settleCashSchema,
  updateCustomerSchema,
  updatePaymentSchema,
} from '../validators/admin.validators.js';
import { idParamsSchema } from '../validators/common.js';
import { cancelOrderSchema } from '../validators/customer.validators.js';
import {
  adminListDeliveriesQuerySchema,
  assignRiderSchema,
} from '../validators/rider.validators.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const handleUpload = (req, res, next) => {
  if (req.is('multipart/form-data')) {
    return upload.single('upiQr')(req, res, next);
  }
  return next();
};

const router = Router();

router.use(requireRole(ROLES.ADMIN));

// Summary
router.get('/summary', admin.getDashboardSummary);

// Order Review & Management
router.get('/orders', validate({ query: adminOrderListQuerySchema }), admin.listOrders);
router.get('/orders/:id', validate({ params: idParamsSchema }), admin.getOrder);
router.post('/orders/:id/start-review', validate({ params: idParamsSchema }), admin.startOrderReview);
router.patch('/orders/:id/review-notes', validate({ params: idParamsSchema, body: saveReviewNotesSchema }), admin.saveOrderReviewNotes);
router.post('/orders/:id/cancel', validate({ params: idParamsSchema, body: cancelOrderSchema }), admin.cancelOrder);
router.delete('/orders/:id', validate({ params: idParamsSchema }), admin.deleteOrder);
router.post('/orders/bulk-delete', validate({ body: bulkOrderIdsSchema }), admin.bulkDeleteOrders);
router.post('/orders/purge', validate({ body: purgeOrdersSchema }), admin.purgeOldOrders);

// Billing & Invoices
router.get('/medicines/last-prices', admin.getLastMedicinePrices);
router.post('/orders/:id/invoices/draft', validate({ params: idParamsSchema, body: saveInvoiceDraftSchema }), admin.saveInvoiceDraft);
router.post('/orders/:id/invoices/send', validate({ params: idParamsSchema }), admin.sendInvoice);
router.post('/orders/:id/invoices/withdraw', validate({ params: idParamsSchema }), admin.withdrawInvoice);
router.get('/invoices', admin.listInvoices);
router.get('/invoices/:id', validate({ params: idParamsSchema }), admin.getInvoice);
router.post('/invoices/:id/approve', validate({ params: idParamsSchema }), admin.approveInvoiceByAdmin);
router.get('/invoices/:id/pdf', validate({ params: idParamsSchema }), admin.downloadInvoicePdf);
router.delete('/invoices/:id', validate({ params: idParamsSchema }), admin.deleteInvoice);
router.post('/invoices/bulk-delete', validate({ body: bulkInvoiceIdsSchema }), admin.bulkDeleteInvoices);

// Customers
router.get('/customers', validate({ query: adminCustomerListQuerySchema }), admin.listAllCustomers);
router.post('/customers/refill-check', admin.runRefillCheck);
router.get('/customers/:id', validate({ params: idParamsSchema }), admin.getCustomer);
router.patch('/customers/:id', validate({ params: idParamsSchema, body: updateCustomerSchema }), admin.updateCustomer);
router.post('/customers/:id/reset-password', validate({ params: idParamsSchema }), admin.resetCustomerPassword);
router.post('/customers/:id/refill-email', validate({ params: idParamsSchema, body: sendRefillEmailSchema }), admin.sendCustomerRefillEmail);
router.post('/customers/:id/refill-whatsapp', validate({ params: idParamsSchema, body: sendRefillEmailSchema }), admin.sendCustomerRefillWhatsApp);
router.delete('/customers/:id', validate({ params: idParamsSchema }), admin.deleteCustomer);
router.post('/customers/bulk-delete', validate({ body: bulkCustomerIdsSchema }), admin.bulkDeleteCustomers);

// Store Settings & UPI QR
router.get('/settings', admin.getSettings);
router.post('/settings', handleUpload, validate({ body: saveStoreSettingsSchema }), admin.saveSettings);

// Delivery Pricing & Distance Calculation
router.get('/delivery-pricing', admin.getDeliveryPricing);
router.post('/delivery-pricing', validate({ body: saveDeliveryPricingSchema }), admin.saveDeliveryPricing);
router.post('/orders/:id/calculate-distance', validate({ params: idParamsSchema }), admin.calculateOrderDistance);

// Delivery Management & Rider Assignment
router.get('/deliveries', validate({ query: adminListDeliveriesQuerySchema }), admin.listAdminDeliveries);
router.get('/deliveries/available-riders', admin.getAvailableRiders);
router.post('/orders/:id/assign-rider', validate({ params: idParamsSchema, body: assignRiderSchema }), admin.assignOrderRider);
router.delete('/deliveries/:id', validate({ params: idParamsSchema }), admin.deleteDelivery);
router.post('/deliveries/bulk-delete', validate({ body: bulkDeliveryIdsSchema }), admin.bulkDeleteDeliveries);

// Payments & Cash Settlements
router.get('/payments', validate({ query: adminPaymentListQuerySchema }), admin.listPayments);
router.get('/payments/summary', admin.getPaymentSummary);
router.post('/payments/settle-cash', validate({ body: settleCashSchema }), admin.settleCashPayments);
router.post('/payments/settle-rider/:riderId', admin.settleRiderCash);
router.patch('/payments/:id', validate({ params: idParamsSchema, body: updatePaymentSchema }), admin.updatePayment);
router.delete('/payments/:id', validate({ params: idParamsSchema }), admin.deletePayment);
router.post('/payments/bulk-delete', validate({ body: bulkPaymentIdsSchema }), admin.bulkDeletePayments);
router.post('/payments/:id/refund', validate({ params: idParamsSchema, body: refundPaymentSchema }), admin.recordRefund);

// Reports & Analytics
router.get('/reports', validate({ query: reportsQuerySchema }), admin.getReports);

export default router;
