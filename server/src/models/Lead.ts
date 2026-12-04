import { Schema, model } from 'mongoose';

export const LEAD_STATUSES = ['new', 'contacted', 'closed'] as const;

const leadSchema = new Schema(
  {
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    property: { type: Schema.Types.ObjectId, ref: 'Property', required: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true, trim: true },
    message: { type: String, default: '', maxlength: 1000 },
    visitDate: { type: Date, default: null },
    status: { type: String, enum: LEAD_STATUSES, default: 'new' },
  },
  { timestamps: true },
);

export const Lead = model('Lead', leadSchema);
