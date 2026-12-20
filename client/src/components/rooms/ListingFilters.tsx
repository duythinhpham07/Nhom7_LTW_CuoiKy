import { useState, type ReactNode } from 'react'
import { Check } from 'lucide-react'
import type { ListingStats } from '../../lib/types'
import { AMENITIES, HANOI_DISTRICTS, PRICE_PRESETS } from '../../lib/constants'
import { cn } from '../ui/cn'

export interface ListingFilterValue {
  school: string[]
  district: string[]
  minPrice?: number
  maxPrice?: number
  minArea?: number
  maxArea?: number
  amenities: string[]
}

interface Props {
  value: ListingFilterValue
  onChange: (patch: Partial<ListingFilterValue>) => void
  districts: ListingStats['districts']
  schools: ListingStats['schools']
}

const AREA_OPTIONS = [
  { label: 'Tất cả', min: undefined, max: undefined },
  { label: 'Đến 18 m²', min: undefined, max: 18 },
  { label: '18–20 m²', min: 18, max: 20 },
  { label: '20–25 m²', min: 20, max: 25 },
  { label: '25–30 m²', min: 25, max: 30 },
  { label: 'Từ 30 m²', min: 30, max: undefined },
]

const toggle = (list: string[], item: string) => (list.includes(item) ? list.filter((v) => v !== item) : [...list, item])

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <fieldset className="border-b border-line pb-5 last:border-0">
    <legend className="mb-3 text-[14px] font-bold">{title}</legend>
    {children}
  </fieldset>
)

const districtItems = (districts: ListingStats['districts']) => {
  const count = new Map(districts.map((d) => [d.district, d.count]))
  return [...HANOI_DISTRICTS]
    .map((district, order) => ({ district, order, rooms: count.get(district) ?? 0 }))
    .sort((a, b) => b.rooms - a.rooms || a.order - b.order)
    .map(({ district, rooms }) => ({ value: district, label: district, hint: String(rooms), muted: rooms === 0 }))
}

const CheckList = ({
  items,
  selected,
  onToggle,
  initial = Infinity,
  unit,
}: {
  items: { value: string; label: string; hint: string; title?: string; muted?: boolean }[]
  selected: string[]
  onToggle: (value: string) => void
  initial?: number
  unit: string
}) => {
  const [expanded, setExpanded] = useState(false)
  const hidden = items.length - initial
  const visible = expanded || hidden <= 1 ? items : items.filter((item, i) => i < initial || selected.includes(item.value))
  return (
    <div className="flex flex-col gap-1">
      {visible.map(({ value, label, hint, title, muted }) => {
        const checked = selected.includes(value)
        return (
          <label key={value} title={title} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-sunken">
            <input type="checkbox" className="peer sr-only" checked={checked} onChange={() => onToggle(value)} />
            <span
              className={cn(
                'flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border-[1.5px] transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-focus',
                checked ? 'border-plate bg-plate text-plate-ink' : 'border-line-strong bg-surface',
              )}
              aria-hidden="true"
            >
              {checked && <Check className="size-3" strokeWidth={3} />}
            </span>
            <span className={cn('flex-1 text-sm', muted && !checked && 'text-muted')}>{label}</span>
            <span className="text-xs text-muted tnum">{hint}</span>
          </label>
        )
      })}
      {hidden > 1 && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
          className="self-start rounded-md px-2 py-1 text-[13px] font-semibold text-plate hover:underline"
        >
          {expanded ? 'Thu gọn' : `Xem thêm ${hidden} ${unit}`}
        </button>
      )}
    </div>
  )
}
const PriceRange = ({ value, onChange }: {
  value: ListingFilterValue
  onChange: Props['onChange']
}) => {
  const [from, setFrom] = useState(String(value.minPrice ?? ''))
  const [to, setTo] = useState(String(value.maxPrice ?? ''))

  const min = from === '' ? undefined : Number(from)
  const max = to === '' ? undefined : Number(to)

  const error =
    (min !== undefined && (!Number.isInteger(min) || min < 0)) ||
    (max !== undefined && (!Number.isInteger(max) || max < 0))
      ? 'Giá phải là số nguyên không âm'
      : min !== undefined && max !== undefined && min > max
        ? 'Giá từ không được lớn hơn giá đến'
        : ''

  return (
    <div className="mb-3 flex flex-col gap-2">
      <label className="text-sm">
        Giá từ (đồng)
        <input
          type="number"
          min={0}
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          aria-invalid={!!error}
          className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2"
        />
      </label>
      <label className="text-sm">
        Giá đến (đồng)
        <input
          type="number"
          min={0}
          value={to}
          onChange={(e) => setTo(e.target.value)}
          aria-invalid={!!error}
          className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2"
        />
      </label>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button
        type="button"
        disabled={!!error}
        onClick={() => {
          if (!error) onChange({ minPrice: min, maxPrice: max })
        }}
        className="rounded-lg bg-plate px-3 py-2 text-sm font-semibold text-plate-ink disabled:opacity-50"
      >
        Áp dụng khoảng giá
      </button>
    </div>
  )
}

export const ListingFilters = ({ value, onChange, districts, schools }: Props) => (
  <div className="flex flex-col gap-5">
    {schools.length > 0 && (
      <Group title="Gần trường">
        <CheckList
          items={schools.map((school) => ({ value: school.name, label: school.short, title: school.name, hint: String(school.count) }))}
          selected={value.school}
          initial={6}
          unit="trường"
          onToggle={(name) => onChange({ school: toggle(value.school, name) })}
        />
      </Group>
    )}

    <Group title="Khu vực">
      <CheckList
        items={districtItems(districts)}
        unit="khu vực"
        selected={value.district}
        onToggle={(district) => onChange({ district: toggle(value.district, district) })}
      />
    </Group>

    <Group title="Giá thuê mỗi tháng">
      <PriceRange
  key={`${value.minPrice ?? ''}:${value.maxPrice ?? ''}`}
  value={value}
  onChange={onChange}
/>
      <div className="flex flex-col gap-1">
        {PRICE_PRESETS.map((preset) => {
          const active = value.minPrice === preset.min && value.maxPrice === preset.max
          return (
            <button
              key={preset.label}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(active ? { minPrice: undefined, maxPrice: undefined } : { minPrice: preset.min, maxPrice: preset.max })}
              className={cn(
                'flex items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors',
                active ? 'bg-plate-soft font-semibold text-plate' : 'hover:bg-sunken',
              )}
            >
              {preset.label}
              {active && <Check className="size-4" />}
            </button>
          )
        })}
      </div>
    </Group>

    <Group title="Diện tích">
      <div className="grid grid-cols-2 gap-1.5">
        {AREA_OPTIONS.map((option) => {
          const active = value.minArea === option.min && value.maxArea === option.max
          return (
            <button
              key={option.label}
              type="button"
              aria-pressed={active}
              onClick={() => onChange({ minArea: option.min, maxArea: option.max })}
              className={cn(
                'h-9 rounded-lg border text-[13px] font-semibold transition-colors',
                active ? 'border-plate bg-plate-soft text-plate' : 'border-line hover:border-line-strong',
              )}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </Group>

    <Group title="Tiện ích cần có">
      <div className="flex flex-wrap gap-1.5">
        {AMENITIES.map((amenity) => {
          const active = value.amenities.includes(amenity)
          return (
            <button
              key={amenity}
              type="button"
              aria-pressed={active}
              onClick={() => onChange({ amenities: toggle(value.amenities, amenity) })}
              className={cn(
                'rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors',
                active ? 'border-plate bg-plate text-plate-ink' : 'border-line bg-surface hover:border-line-strong',
              )}
            >
              {amenity}
            </button>
          )
        })}
      </div>
    </Group>
  </div>
)
