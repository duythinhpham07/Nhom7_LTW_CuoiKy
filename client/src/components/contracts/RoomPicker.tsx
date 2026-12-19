import { useState } from 'react'
import { Check } from 'lucide-react'
import { useFetch } from '../../hooks/useFetch'
import type { Paged, Property, Room } from '../../lib/types'
import { formatMillion } from '../../lib/format'
import { RoomPlate } from '../ui/RoomPlate'
import { Button } from '../ui/Button'
import { Select } from '../ui/Field'
import { EmptyState } from '../ui/EmptyState'
import { Skeleton } from '../ui/Skeleton'
import { cn } from '../ui/cn'

interface Props {
  selectedId: string
  onSelect: (room: Room) => void
  onNext: (room: Room) => void
}

export const RoomPicker = ({ selectedId, onSelect, onNext }: Props) => {
  const [propertyFilter, setPropertyFilter] = useState('')
  const properties = useFetch<{ items: Property[] }>('/properties')
  const rooms = useFetch<Paged<Room>>('/rooms', { status: 'vacant', property: propertyFilter, limit: 100 })
  const selected = rooms.data?.items.find((r) => r._id === selectedId)

  return (
    <section aria-labelledby="step-room">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="step-room" className="text-lg font-bold">
          Phòng nào sẽ cho thuê?
        </h2>
        <label htmlFor="create-property" className="sr-only">
          Dãy trọ
        </label>
        <Select id="create-property" value={propertyFilter} onChange={(e) => setPropertyFilter(e.target.value)} className="h-10 w-auto text-sm">
          <option value="">Mọi dãy trọ</option>
          {properties.data?.items.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </Select>
      </div>
      {rooms.loading && !rooms.data ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : !rooms.data?.items.length ? (
        <EmptyState title="Không còn phòng trống" description="Kết thúc một hợp đồng cũ hoặc thêm phòng mới để tạo hợp đồng." />
      ) : (
        <div role="radiogroup" aria-label="Phòng trống" className="grid gap-2 sm:grid-cols-2">
          {rooms.data.items.map((r) => {
            const active = r._id === selectedId
            return (
              <button
                key={r._id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onSelect(r)}
                className={cn(
                  'flex items-center gap-3 rounded-card border-2 bg-surface p-3.5 text-left transition-colors',
                  active ? 'border-plate bg-plate-soft/50' : 'border-line hover:border-line-strong',
                )}
              >
                <RoomPlate code={r.code} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{typeof r.property === 'string' ? '' : r.property.name}</span>
                  <span className="text-xs text-muted tnum">
                    {formatMillion(r.price)}/tháng, {r.area} m², tối đa {r.maxPeople} người
                  </span>
                </span>
                {active && <Check className="size-5 text-plate" />}
              </button>
            )
          })}
        </div>
      )}
      <div className="mt-6 flex justify-end">
        <Button onClick={() => selected && onNext(selected)} disabled={!selected}>
          Tiếp: chọn người thuê
        </Button>
      </div>
    </section>
  )
}
