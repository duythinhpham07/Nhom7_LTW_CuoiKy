const numberFormat = new Intl.NumberFormat('vi-VN')

export const formatNumber = (value: number) => numberFormat.format(Math.round(value))

export const formatVND = (value: number) => `${numberFormat.format(Math.round(value))} đ`

export const formatMillion = (value: number) => {
  if (value >= 1_000_000) {
    const million = value / 1_000_000
    return `${million.toLocaleString('vi-VN', { maximumFractionDigits: million >= 100 ? 0 : 1 })} tr`
  }
  if (value >= 1000) return `${Math.round(value / 1000)}k`
  return String(value)
}

export const formatDistance = (meters: number) =>
  meters < 1000 ? `${Math.round(meters / 50) * 50} m` : `${(meters / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} km`

export const walkMinutes = (meters: number) => Math.max(1, Math.round(meters / 80))

export const formatDate = (value?: string | Date | null) =>
  value ? new Date(value).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'

const pad = (n: number) => String(n).padStart(2, '0')

export const formatDateTime = (value?: string | Date | null) => {
  if (!value) return '—'
  const d = new Date(value)
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ngày ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
}

export const formatPeriod = (period: string) => {
  const [year, month] = period.split('-')
  return `${month}/${year}`
}

export const periodLabel = (period: string) => {
  const [year, month] = period.split('-')
  return `Tháng ${Number(month)}/${year}`
}

export const shortMonth = (period: string) => `T${Number(period.split('-')[1])}`

export const currentPeriod = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`

export const shiftPeriod = (period: string, delta: number) => {
  const [year, month] = period.split('-').map(Number)
  return currentPeriod(new Date(year, month - 1 + delta, 1))
}

export const toInputDate = (value?: string | Date | null) => {
  if (!value) return ''
  const date = new Date(value)
  const offset = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - offset).toISOString().slice(0, 10)
}

export const relativeDays = (value: string | Date) => {
  const diff = Math.round((new Date(value).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000)
  if (diff === 0) return 'hôm nay'
  if (diff === 1) return 'ngày mai'
  if (diff === -1) return 'hôm qua'
  return diff > 0 ? `${diff} ngày nữa` : `${-diff} ngày trước`
}

export const timeAgo = (value: string | Date) => {
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000)
  if (minutes < 1) return 'vừa xong'
  if (minutes < 60) return `${minutes} phút trước`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} giờ trước`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days} ngày trước`
  return formatDate(value)
}

export const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
