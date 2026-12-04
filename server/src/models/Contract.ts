import { Schema, model } from 'mongoose';

export const CONTRACT_STATUSES = ['active', 'ended'] as const;

const contractSchema = new Schema(
  {
    code: { type: String, required: true, unique: true },
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    property: { type: Schema.Types.ObjectId, ref: 'Property', required: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tenant: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    rent: { type: Number, required: true, min: 0 },
    deposit: { type: Number, default: 0, min: 0 },
    occupants: { type: Number, default: 1, min: 1, max: 10 },
    startElectric: { type: Number, required: true, min: 0 },
    startWater: { type: Number, required: true, min: 0 },
    status: { type: String, enum: CONTRACT_STATUSES, default: 'active' },
    endedAt: { type: Date, default: null },
    note: { type: String, default: '', maxlength: 1000 },
  },
  { timestamps: true },
);

contractSchema.index(
  { room: 1 },
  { unique: true, partialFilterExpression: { status: 'active' }, name: 'one_active_contract_per_room' },
);
contractSchema.index(
  { tenant: 1 },
  { unique: true, partialFilterExpression: { status: 'active' }, name: 'one_active_contract_per_tenant' },
);
contractSchema.index({ owner: 1, status: 1, endDate: 1 });

export const Contract = model('Contract', contractSchema);
