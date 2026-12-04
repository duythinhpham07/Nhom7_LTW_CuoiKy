import { Schema, model } from 'mongoose';

export const INVOICE_STATUSES = ['unpaid', 'paid'] as const;
export const PAYMENT_METHODS = ['cash', 'transfer'] as const;

const tierSchema = new Schema(
  {
    label: String,
    kwh: Number,
    unitPrice: Number,
    amount: Number,
  },
  { _id: false },
);

const lineSchema = new Schema(
  {
    kind: { type: String, enum: ['rent', 'electric', 'water', 'service'], required: true },
    label: { type: String, required: true },
    quantity: { type: Number, required: true },
    unit: { type: String, default: '' },
    unitPrice: { type: Number, required: true },
    amount: { type: Number, required: true },
    tiers: { type: [tierSchema], default: undefined },
  },
  { _id: false },
);

const meterSchema = new Schema(
  { old: { type: Number, required: true }, new: { type: Number, required: true }, used: { type: Number, required: true } },
  { _id: false },
);

const invoiceSchema = new Schema(
  {
    code: { type: String, required: true, unique: true },
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    property: { type: Schema.Types.ObjectId, ref: 'Property', required: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tenant: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    contract: { type: Schema.Types.ObjectId, ref: 'Contract', required: true },
    reading: { type: Schema.Types.ObjectId, ref: 'MeterReading', required: true },
    period: { type: String, required: true },
    electric: { type: meterSchema, required: true },
    water: { type: meterSchema, required: true },
    lines: { type: [lineSchema], required: true },
    total: { type: Number, required: true, min: 0 },
    dueDate: { type: Date, required: true },
    status: { type: String, enum: INVOICE_STATUSES, default: 'unpaid', index: true },
    paidAt: { type: Date, default: null },
    paymentMethod: { type: String, enum: [...PAYMENT_METHODS, null], default: null },
    remindedAt: { type: Date, default: null },
    reminderCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

invoiceSchema.index({ room: 1, period: 1 }, { unique: true });
invoiceSchema.index({ owner: 1, period: -1 });

export const Invoice = model('Invoice', invoiceSchema);
