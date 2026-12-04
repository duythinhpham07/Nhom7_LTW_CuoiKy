import { Schema, model } from 'mongoose';

const meterReadingSchema = new Schema(
  {
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    property: { type: Schema.Types.ObjectId, ref: 'Property', required: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    contract: { type: Schema.Types.ObjectId, ref: 'Contract', required: true },
    period: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ },
    electricOld: { type: Number, required: true, min: 0 },
    electricNew: { type: Number, required: true, min: 0 },
    waterOld: { type: Number, required: true, min: 0 },
    waterNew: { type: Number, required: true, min: 0 },
    recordedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

meterReadingSchema.index({ room: 1, period: 1 }, { unique: true });

export const MeterReading = model('MeterReading', meterReadingSchema);
