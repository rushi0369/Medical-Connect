import mongoose, { Schema } from 'mongoose';
import { SINGLETON_KEY } from '../config/constants.js';
import { addressSnapshotSchema } from './shared/address.schema.js';

// The store's own details. A unique key allows only one record to exist.
const storeSettingsSchema = new Schema(
  {
    key: { type: String, default: SINGLETON_KEY, immutable: true },
    storeName: { type: String, trim: true, maxlength: 120, default: 'CK Medical' },
    contactPhone: { type: String, trim: true, maxlength: 20 },
    contactEmail: { type: String, trim: true, lowercase: true, maxlength: 254 },
    upiId: { type: String, trim: true, maxlength: 100 },
    upiQrUrl: { type: String, trim: true, maxlength: 500 },
    // The start point for every road distance. Set on the map in Phase 5.
    address: { type: addressSnapshotSchema },
    autoRefillEnabled: { type: Boolean, default: true },
    autoRefillEmailEnabled: { type: Boolean, default: true },
    autoRefillWhatsappEnabled: { type: Boolean, default: true },
    orderWhatsappUpdatesEnabled: { type: Boolean, default: true },
    refillReminderDays: { type: Number, default: 25, min: 1, max: 365 },
    refillReminderMinutes: { type: Number, min: 1, max: 1440, default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

storeSettingsSchema.index({ key: 1 }, { unique: true });

export const StoreSettings = mongoose.model('StoreSettings', storeSettingsSchema);
