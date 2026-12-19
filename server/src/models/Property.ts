import { Schema, model } from 'mongoose';
import { HANOI_DISTRICTS, UNIVERSITY_NAMES } from './hanoi.js';

export { HANOI_DISTRICTS };

export const ELECTRIC_MODES = ['flat', 'tiered'] as const;

const propertySchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    address: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true, enum: HANOI_DISTRICTS },
    nearSchools: {
      type: [
        {
          _id: false,
          name: { type: String, required: true, enum: UNIVERSITY_NAMES },
          distance: { type: Number, required: true, min: 50, max: 20000 },
        },
      ],
      default: [],
    },
    description: { type: String, default: '', maxlength: 2000 },
    coverImage: { type: String, default: '' },
    electricMode: { type: String, enum: ELECTRIC_MODES, default: 'flat' },
    electricPrice: { type: Number, required: true, min: 0 },
    waterPrice: { type: Number, required: true, min: 0 },
    serviceFee: { type: Number, default: 0, min: 0 },
    paymentDay: { type: Number, default: 5, min: 1, max: 28 },
    bankInfo: { type: String, default: '' },
  },
  { timestamps: true },
);

export const Property = model('Property', propertySchema);
