import { z } from 'zod';
import { ELECTRIC_MODES, HANOI_DISTRICTS } from '../models/Property.js';
import { UNIVERSITY_NAMES } from '../models/hanoi.js';
import { REQUEST_CATEGORIES, REQUEST_STATUSES } from '../models/MaintenanceRequest.js';
import { LEAD_STATUSES } from '../models/Lead.js';
import { PAYMENT_METHODS } from '../models/Invoice.js';

const phone = z
  .string({ error: 'Vui lòng nhập số điện thoại' })
  .trim()
  .regex(/^0\d{9}$/, 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0');

const email = z.string({ error: 'Vui lòng nhập email' }).trim().toLowerCase().pipe(z.email('Email không hợp lệ'));

const password = z
  .string({ error: 'Vui lòng nhập mật khẩu' })
  .min(6, 'Mật khẩu tối thiểu 6 ký tự')
  .max(64, 'Mật khẩu tối đa 64 ký tự');

const name = z.string({ error: 'Vui lòng nhập họ tên' }).trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(80);

const money = (label: string) =>
  z.coerce.number({ error: `${label} phải là số` }).int(`${label} phải là số nguyên`).min(0, `${label} không được âm`);

const objectId = (label: string) => z.string({ error: `Thiếu ${label}` }).regex(/^[a-f\d]{24}$/i, `${label} không hợp lệ`);

const imageList = z.array(z.string().max(300)).max(6, 'Tối đa 6 ảnh').default([]);

export const registerSchema = z.object({
  name,
  email,
  phone,
  password,
  role: z.enum(['owner', 'tenant'], { error: 'Vai trò phải là chủ trọ hoặc người thuê' }),
});

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Vui lòng nhập mật khẩu' }).min(1, 'Vui lòng nhập mật khẩu'),
});

export const profileSchema = z.object({
  name,
  phone,
  avatar: z.string().max(300).optional(),
  hometown: z.string().trim().max(120).optional(),
});

export const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Nhập mật khẩu hiện tại'),
    newPassword: password,
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'Mật khẩu mới phải khác mật khẩu cũ',
    path: ['newPassword'],
  });

export const propertySchema = z.object({
  name: z.string().trim().min(2, 'Tên dãy trọ tối thiểu 2 ký tự').max(100),
  address: z.string().trim().min(5, 'Vui lòng nhập địa chỉ đầy đủ'),
  district: z.enum(HANOI_DISTRICTS, { error: 'Chọn một trong 12 khu vực của Hà Nội' }),
  nearSchools: z
    .array(
      z.object({
        name: z.enum(UNIVERSITY_NAMES, { error: 'Trường không có trong danh sách' }),
        distance: z.coerce
          .number({ error: 'Khoảng cách phải là số mét' })
          .int('Khoảng cách tính bằng mét, không có số lẻ')
          .min(50, 'Khoảng cách tối thiểu 50 m')
          .max(20000, 'Khoảng cách tối đa 20 km'),
      }),
    )
    .max(3, 'Chọn tối đa 3 trường')
    .refine((list) => new Set(list.map((s) => s.name)).size === list.length, 'Mỗi trường chỉ chọn một lần')
    .default([]),
  description: z.string().max(2000).default(''),
  coverImage: z.string().max(300).default(''),
  electricMode: z.enum(ELECTRIC_MODES).default('flat'),
  electricPrice: money('Giá điện').refine((v) => v <= 10000, 'Giá điện tối đa 10.000 đ/kWh'),
  waterPrice: money('Giá nước').refine((v) => v <= 200000, 'Giá nước tối đa 200.000 đ/m³'),
  serviceFee: money('Phí dịch vụ').default(0),
  paymentDay: z.coerce.number().int().min(1, 'Ngày từ 1 đến 28').max(28, 'Ngày từ 1 đến 28').default(5),
  bankInfo: z.string().trim().max(200).default(''),
});

export const roomSchema = z.object({
  property: objectId('dãy trọ'),
  code: z
    .string()
    .trim()
    .min(1, 'Nhập mã phòng')
    .max(10, 'Mã phòng tối đa 10 ký tự')
    .regex(/^[A-Za-z0-9.-]+$/, 'Mã phòng chỉ gồm chữ, số, dấu chấm hoặc gạch'),
  floor: z.coerce.number().int().min(0).max(50).default(1),
  price: money('Giá thuê').refine((v) => v >= 100000, 'Giá thuê tối thiểu 100.000 đ'),
  area: z.coerce.number({ error: 'Diện tích phải là số' }).positive('Diện tích phải lớn hơn 0').max(500),
  maxPeople: z.coerce.number().int().min(1).max(10).default(2),
  images: imageList,
  amenities: z.array(z.string().trim().max(40)).max(20).default([]),
  description: z.string().max(2000).default(''),
});

export const roomStatusSchema = z.object({
  status: z.enum(['vacant', 'maintenance'], { error: 'Chỉ đổi được giữa Trống và Đang sửa' }),
});

export const tenantCreateSchema = z.object({
  name,
  email,
  phone,
  password: password.default('123456'),
  idNumber: z.string().trim().max(20).default(''),
  hometown: z.string().trim().max(120).default(''),
});

export const contractSchema = z
  .object({
    room: objectId('phòng'),
    tenant: objectId('người thuê'),
    startDate: z.coerce.date({ error: 'Ngày bắt đầu không hợp lệ' }),
    endDate: z.coerce.date({ error: 'Ngày kết thúc không hợp lệ' }),
    rent: money('Giá thuê').optional(),
    deposit: money('Tiền cọc').default(0),
    occupants: z.coerce.number().int().min(1, 'Ít nhất 1 người').max(10).default(1),
    startElectric: money('Chỉ số điện ban đầu'),
    startWater: money('Chỉ số nước ban đầu'),
    note: z.string().max(1000).default(''),
  })
  .refine((data) => data.endDate > data.startDate, {
    message: 'Ngày kết thúc phải sau ngày bắt đầu',
    path: ['endDate'],
  });

export const contractUpdateSchema = z.object({
  endDate: z.coerce.date().optional(),
  deposit: money('Tiền cọc').optional(),
  occupants: z.coerce.number().int().min(1).max(10).optional(),
  note: z.string().max(1000).optional(),
});

export const readingBulkSchema = z.object({
  period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Kỳ phải có dạng YYYY-MM'),
  rows: z
    .array(
      z.object({
        room: objectId('phòng'),
        electricNew: z.union([z.number(), z.string()]),
        waterNew: z.union([z.number(), z.string()]),
      }),
    )
    .min(1, 'Chưa có dòng nào để lưu')
    .max(500),
});

export const generateInvoicesSchema = z.object({
  period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Kỳ phải có dạng YYYY-MM'),
  property: objectId('dãy trọ').optional(),
});

export const paySchema = z.object({
  paymentMethod: z.enum(PAYMENT_METHODS, { error: 'Hình thức thanh toán không hợp lệ' }),
});

export const requestCreateSchema = z.object({
  title: z.string().trim().min(5, 'Tiêu đề tối thiểu 5 ký tự').max(120),
  description: z.string().trim().min(10, 'Mô tả tối thiểu 10 ký tự').max(2000),
  category: z.enum(REQUEST_CATEGORIES).default('other'),
  images: imageList,
});

export const requestStatusSchema = z.object({
  status: z.enum(REQUEST_STATUSES),
  note: z.string().trim().max(500).default(''),
});

export const leadCreateSchema = z.object({
  room: objectId('phòng'),
  name,
  phone,
  message: z.string().trim().max(1000).default(''),
  visitDate: z.coerce.date().optional(),
});

export const leadStatusSchema = z.object({
  status: z.enum(LEAD_STATUSES),
});
