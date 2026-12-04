import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import type { ListingStats } from '../../lib/types'
import { AMENITIES, PRICE_PRESETS } from '../../lib/constants'
import { cn } from '../ui/cn'

export interface ListingFilterValue {
  district: string[]
  minPrice?: number
  maxPrice?: number
  minArea?: number
  amenities: string[]
}

interface Props {
  value: ListingFilterValue
  onChange: (patch: Partial<ListingFilterValue>) => void
  districts: ListingStats['districts']
}

const AREA_OPTIONS = [
  { label: 'Tất cả', value: undefined },
  { label: 'Từ 18 m²', value: 18 },
  { label: 'Từ 25 m²', value: 25 },
  { label: 'Từ 30 m²', value: 30 },
]

const toggle = (list: string[], item: string) => (list.includes(item) ? list.filter((v) => v !== item) : [...list, item])

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <fieldset className="border-b border-line pb-5 last:border-0">
    <legend className="mb-3 text-[14px] font-bold">{title}</legend>
    {children}
  </fieldset>
)

export const ListingFilters = ({ value, onChange, districts }: Props) => (
  <div className="flex flex-col gap-5">
    <Group title="Khu vực">
      <div className="flex flex-col gap-1">
        {districts.map(({ district, count }) => {
          const checked = value.district.includes(district)
          return (
            <label key={district} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-sunken">
              <input
                type="checkbox"
                className="peer sr-only"
                checked={checked}
                onChange={() => onChange({ district: toggle(value.district, district) })}
              />
              <span
                className={cn(
                  'flex size-[18px] items-center justify-center rounded-[5px] border-[1.5px] transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-focus',
                  checked ? 'border-plate bg-plate text-plate-ink' : 'border-line-strong bg-surface',
                )}
                aria-hidden="true"
              >
                {checked && <Check className="size-3" strokeWidth={3} />}
              </span>
              <span className="flex-1 text-sm">{district}</span>
              <span className="text-xs text-muted tnum">{count}</span>
            </label>
          )
        })}
      </div>
    </Group>

    <Group title="Giá thuê mỗi tháng">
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
          const active = value.minArea === option.value
          return (
            <button
              key={option.label}
              type="button"
              aria-pressed={active}
              onClick={() => onChange({ minArea: option.value })}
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
