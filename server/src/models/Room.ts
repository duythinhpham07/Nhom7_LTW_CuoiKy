import { Schema, model } from 'mongoose';

export const ROOM_STATUSES = ['vacant', 'occupied', 'maintenance'] as const;
export type RoomStatus = (typeof ROOM_STATUSES)[number];

const roomSchema = new Schema(
  {
    property: { type: Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    code: { type: String, required: true, trim: true, uppercase: true, maxlength: 10 },
    floor: { type: Number, default: 1, min: 0, max: 50 },
    price: { type: Number, required: true, min: 0 },
    area: { type: Number, required: true, min: 1 },
    maxPeople: { type: Number, default: 2, min: 1, max: 10 },
    status: { type: String, enum: ROOM_STATUSES, default: 'vacant', index: true },
    images: { type: [String], default: [] },
    amenities: { type: [String], default: [] },
    description: { type: String, default: '', maxlength: 2000 },
  },
  { timestamps: true },
);

roomSchema.index({ property: 1, code: 1 }, { unique: true });
roomSchema.index({ status: 1, price: 1 });

export const Room = model('Room', roomSchema);
