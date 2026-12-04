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
