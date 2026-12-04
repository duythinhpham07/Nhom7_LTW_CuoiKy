import type { Types } from 'mongoose';
import { Property } from '../models/Property.js';
import { Room } from '../models/Room.js';
import { AppError } from '../utils/AppError.js';
import { toObjectId } from '../utils/helpers.js';

const sameId = (a: unknown, b: unknown) => String(a) === String(b);

export const findOwnedProperty = async (id: string, ownerId: Types.ObjectId) => {
  const property = await Property.findById(toObjectId(id, 'Mã dãy trọ'));
  if (!property) throw AppError.notFound('Không tìm thấy dãy trọ');
  if (!sameId(property.owner, ownerId)) throw AppError.forbidden('Dãy trọ này không thuộc quyền quản lý của bạn');
  return property;
};

export const findOwnedRoom = async (id: string, ownerId: Types.ObjectId) => {
  const room = await Room.findById(toObjectId(id, 'Mã phòng'));
  if (!room) throw AppError.notFound('Không tìm thấy phòng');
  if (!sameId(room.owner, ownerId)) throw AppError.forbidden('Phòng này không thuộc quyền quản lý của bạn');
  return room;
};

export const assertOwner = (ownerOfDoc: unknown, userId: Types.ObjectId, message?: string) => {
  if (!sameId(ownerOfDoc, userId)) throw AppError.forbidden(message);
};

export { sameId };
