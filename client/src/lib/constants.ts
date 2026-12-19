import type { LeadStatus, RequestCategory, RequestStatus, RoomStatus } from './types'

export const ROOM_STATUS: Record<RoomStatus, { label: string; tone: 'ok' | 'plate' | 'wait' }> = {
  vacant: { label: 'Trống', tone: 'ok' },
  occupied: { label: 'Đang thuê', tone: 'plate' },
  maintenance: { label: 'Đang sửa', tone: 'wait' },
}

export const REQUEST_STATUS: Record<RequestStatus, { label: string; tone: 'debt' | 'wait' | 'ok' }> = {
  new: { label: 'Mới', tone: 'debt' },
  in_progress: { label: 'Đang xử lý', tone: 'wait' },
  done: { label: 'Xong', tone: 'ok' },
}

export const REQUEST_FLOW: RequestStatus[] = ['new', 'in_progress', 'done']

export const REQUEST_CATEGORY: Record<RequestCategory, string> = {
  electric: 'Điện',
  water: 'Nước',
  furniture: 'Nội thất',
  internet: 'Internet',
  other: 'Khác',
}

export const LEAD_STATUS: Record<LeadStatus, { label: string; tone: 'debt' | 'plate' | 'neutral' }> = {
  new: { label: 'Chưa gọi', tone: 'debt' },
  contacted: { label: 'Đã liên hệ', tone: 'plate' },
  closed: { label: 'Đã xong', tone: 'neutral' },
}

export const AMENITIES = [
  'Điều hòa',
  'Nóng lạnh',
  'Wifi',
  'Vệ sinh khép kín',
  'Gác xép',
  'Ban công',
  'Bếp riêng',
  'Tủ lạnh',
  'Máy giặt chung',
  'Chỗ để xe',
  'Giờ giấc tự do',
  'Thang máy',
]

export const EVN_TIERS = [
  { label: 'Bậc 1', range: '0–50', limit: 50, unitPrice: 1984 },
  { label: 'Bậc 2', range: '51–100', limit: 50, unitPrice: 2050 },
  { label: 'Bậc 3', range: '101–200', limit: 100, unitPrice: 2380 },
  { label: 'Bậc 4', range: '201–300', limit: 100, unitPrice: 2998 },
  { label: 'Bậc 5', range: '301–400', limit: 100, unitPrice: 3350 },
  { label: 'Bậc 6', range: 'từ 401', limit: Number.POSITIVE_INFINITY, unitPrice: 3460 },
]

export const calcTiered = (kwh: number, occupants = 1) => {
  const factor = Math.max(1, Math.ceil(occupants / 4))
  let remaining = kwh
  let amount = 0
  for (const tier of EVN_TIERS) {
    if (remaining <= 0) break
    const used = Math.min(remaining, tier.limit * factor)
    amount += used * tier.unitPrice
    remaining -= used
  }
  return Math.round(amount)
}

export const PRICE_PRESETS = [
  { label: 'Dưới 2,5 triệu', min: undefined, max: 2500000 },
  { label: '2,5 – 3,5 triệu', min: 2500000, max: 3500000 },
  { label: '3,5 – 5 triệu', min: 3500000, max: 5000000 },
  { label: 'Trên 5 triệu', min: 5000000, max: undefined },
]

export const HANOI_DISTRICTS = [
  'Ba Đình',
  'Bắc Từ Liêm',
  'Cầu Giấy',
  'Đống Đa',
  'Hà Đông',
  'Hai Bà Trưng',
  'Hoàn Kiếm',
  'Hoàng Mai',
  'Long Biên',
  'Nam Từ Liêm',
  'Tây Hồ',
  'Thanh Xuân',
] as const

export const UNIVERSITIES = [
  { name: 'Đại học Quốc gia Hà Nội', short: 'ĐHQG Hà Nội', district: 'Cầu Giấy', aliases: ['VNU', 'Quốc gia'] },
  { name: 'Đại học Sư phạm Hà Nội', short: 'Sư phạm', district: 'Cầu Giấy', aliases: ['HNUE'] },
  { name: 'Đại học Thương mại', short: 'Thương mại', district: 'Cầu Giấy', aliases: ['TMU'] },
  { name: 'Học viện Báo chí và Tuyên truyền', short: 'Báo chí', district: 'Cầu Giấy', aliases: ['AJC'] },
  { name: 'Đại học Ngoại thương', short: 'Ngoại thương', district: 'Đống Đa', aliases: ['FTU'] },
  { name: 'Học viện Ngoại giao', short: 'Ngoại giao', district: 'Đống Đa', aliases: ['DAV'] },
  { name: 'Đại học Giao thông Vận tải', short: 'Giao thông Vận tải', district: 'Đống Đa', aliases: ['UTC'] },
  { name: 'Đại học Thủy lợi', short: 'Thủy lợi', district: 'Đống Đa', aliases: ['WRU', 'TLU'] },
  { name: 'Đại học Y Hà Nội', short: 'Y Hà Nội', district: 'Đống Đa', aliases: ['HMU', 'Y khoa'] },
  { name: 'Đại học Luật Hà Nội', short: 'Luật Hà Nội', district: 'Đống Đa', aliases: ['HLU'] },
  { name: 'Học viện Ngân hàng', short: 'Học viện Ngân hàng', district: 'Đống Đa', aliases: ['BA', 'HVNH'] },
  { name: 'Đại học Bách khoa Hà Nội', short: 'Bách khoa', district: 'Hai Bà Trưng', aliases: ['HUST', 'BKHN'] },
  { name: 'Đại học Kinh tế Quốc dân', short: 'Kinh tế Quốc dân', district: 'Hai Bà Trưng', aliases: ['NEU', 'KTQD'] },
  { name: 'Đại học Xây dựng Hà Nội', short: 'Xây dựng Hà Nội', district: 'Hai Bà Trưng', aliases: ['HUCE'] },
  { name: 'Đại học Thăng Long', short: 'Thăng Long', district: 'Hoàng Mai', aliases: ['TLU'] },
  { name: 'Đại học Khoa học Tự nhiên', short: 'KHTN', district: 'Thanh Xuân', aliases: ['HUS', 'KHTN'] },
  { name: 'Đại học Kiến trúc Hà Nội', short: 'Kiến trúc', district: 'Thanh Xuân', aliases: ['HAU'] },
  { name: 'Học viện Công nghệ Bưu chính Viễn thông', short: 'PTIT', district: 'Hà Đông', aliases: ['PTIT', 'HVBCVT'] },
  { name: 'Đại học Hà Nội', short: 'ĐH Hà Nội', district: 'Nam Từ Liêm', aliases: ['HANU'] },
  { name: 'Đại học Phenikaa', short: 'Phenikaa', district: 'Hà Đông', aliases: ['PKA'] },
  { name: 'Đại học Mỏ - Địa chất', short: 'Mỏ - Địa chất', district: 'Bắc Từ Liêm', aliases: ['HUMG'] },
  { name: 'Đại học Công nghiệp Hà Nội', short: 'Công nghiệp Hà Nội', district: 'Bắc Từ Liêm', aliases: ['HaUI'] },
  { name: 'Học viện Tài chính', short: 'Học viện Tài chính', district: 'Bắc Từ Liêm', aliases: ['AOF', 'HVTC'] },
] as const

export const UNIVERSITY_SHORT: Record<string, string> = Object.fromEntries(UNIVERSITIES.map((u) => [u.name, u.short]))
