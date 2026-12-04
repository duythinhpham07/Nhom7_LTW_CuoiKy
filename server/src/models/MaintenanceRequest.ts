import { Schema, model } from 'mongoose';

export const REQUEST_STATUSES = ['new', 'in_progress', 'done'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export const REQUEST_CATEGORIES = ['electric', 'water', 'furniture', 'internet', 'other'] as const;

const historySchema = new Schema(
  {
    status: { type: String, enum: REQUEST_STATUSES, required: true },
    note: { type: String, default: '' },
    by: { type: Schema.Types.ObjectId, ref: 'User' },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const maintenanceRequestSchema = new Schema(
  {
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    property: { type: Schema.Types.ObjectId, ref: 'Property', required: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tenant: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, maxlength: 2000 },
    category: { type: String, enum: REQUEST_CATEGORIES, default: 'other' },
    images: { type: [String], default: [] },
    status: { type: String, enum: REQUEST_STATUSES, default: 'new', index: true },
    history: { type: [historySchema], default: [] },
  },
  { timestamps: true },
);

export const MaintenanceRequest = model('MaintenanceRequest', maintenanceRequestSchema);
