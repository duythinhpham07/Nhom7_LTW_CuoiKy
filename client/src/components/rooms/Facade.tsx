import { useMemo, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { ChevronDown } from 'lucide-react'
import type { FacadeOption, ListingStats } from '../../lib/types'
import { formatMillion } from '../../lib/format'
import { cn } from '../ui/cn'

type FacadeData = NonNullable<ListingStats['facade']>

const Window = ({ room, index }: { room: FacadeData['rooms'][number]; index: number }) => {
  const vacant = room.status === 'vacant'
  const repair = room.status === 'maintenance'
  const style = { animationDelay: `${300 + index * 70}ms` } as CSSProperties

  const pane = (
    <span
      className={cn(
        'relative block h-12 w-full overflow-hidden rounded-[3px] border-[3px] border-[#0d1630] sm:h-14',
        vacant && 'shadow-[0_0_22px_2px_rgb(255_200_80/0.45)]',
      )}
    >
      <span className="absolute inset-0 bg-[#1a2647]" />
      {vacant && (
        <span
          className="absolute inset-0 animate-[window-on_.9s_ease-out_both] bg-[radial-gradient(circle_at_50%_35%,#fff3c4,#ffd257_45%,#f0a92c)]"
          style={style}
        />
      )}
      {room.status === 'occupied' && (
        <>
          <span className="absolute inset-0 bg-[linear-gradient(#24345f,#1c2a50)]" />
          <span className="absolute inset-y-0 left-0 w-[46%] bg-[linear-gradient(90deg,#3b4f86,#33467a)] [clip-path:polygon(0_0,100%_0,70%_100%,0_100%)]" />
          <span className="absolute inset-y-0 right-0 w-[30%] bg-[linear-gradient(270deg,#3b4f86,#33467a)]" />
        </>
      )}
      {repair && (
        <span className="absolute inset-0 bg-[repeating-linear-gradient(-45deg,#e8b33a_0_6px,#1a2647_6px_12px)] opacity-80" />
      )}
      <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 bg-[#0d1630]" />
      <span className="absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 bg-[#0d1630]" />
    </span>
  )

  return (
    <div className="flex flex-col items-center gap-1.5">
      {vacant ? (
        <Link
          to={`/phong/${room._id}`}
          className="group relative block w-full rounded-[4px] focus-visible:outline-offset-4"
          aria-label={`Phòng ${room.code} còn trống, giá ${formatMillion(room.price)} mỗi tháng`}
        >
          {pane}
          <span className="pointer-events-none absolute -top-9 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-white px-2 py-1 text-xs font-bold text-[#14213d] opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            {formatMillion(room.price)}/tháng
          </span>
        </Link>
      ) : (
        <span className="block w-full" aria-hidden="true">
          {pane}
        </span>
      )}
      <span
        className={cn(
          'inline-flex h-[18px] items-stretch rounded-[3px] p-[1.5px] text-[9.5px] leading-none',
          vacant ? 'bg-[#2a4ea8] text-white' : 'bg-[#2a3a66] text-[#9fb0d8]',
        )}
      >
        <span className="flex items-center rounded-[2px] border border-current/70 px-1 font-bold display-tight">{room.code}</span>
      </span>
    </div>
  )
}

type FacadeProps = {
  data: FacadeData
  options?: FacadeOption[]
  onSelect?: (id: string) => void
  className?: string
}

const groupByDistrict = (options: FacadeOption[]) => {
  const groups = new Map<string, FacadeOption[]>()
  options.forEach((o) => groups.set(o.district, [...(groups.get(o.district) ?? []), o]))
  return [...groups.entries()]
}

export const Facade = ({ data, options, onSelect, className }: FacadeProps) => {
  const floors = useMemo(() => {
    const byFloor = new Map<number, FacadeData['rooms']>()
    data.rooms.forEach((room) => byFloor.set(room.floor, [...(byFloor.get(room.floor) ?? []), room]))
    const sorted = [...byFloor.entries()].sort((a, b) => b[0] - a[0])
    return sorted.map(([floor, rooms], i) => ({
      floor,
      rooms,
      start: sorted.slice(0, i).reduce((sum, [, list]) => sum + list.length, 0),
    }))
  }, [data.rooms])

  const perFloor = Math.max(...floors.map(({ rooms }) => rooms.length))
  const houseNumber = data.address.match(/Số\s*(\d+)/i)?.[1] ?? '7'

  return (
    <figure className={cn('relative select-none', className)} aria-label={`Mặt tiền ${data.name}: ${data.vacant} phòng trống`}>
      <div className="relative mx-auto" style={{ maxWidth: perFloor * 92 + 72 }}>
        <div className="mx-3 flex items-end justify-center">
          <div className="relative -mb-px w-full rounded-t-md border-x-[6px] border-t-[6px] border-[#33467a] bg-[#1d3f8f] px-3 py-2 text-center shadow-[0_6px_0_#14244f]">
            {options && options.length > 1 && onSelect ? (
              <label className="group relative block cursor-pointer">
                <span className="sr-only">Chọn dãy trọ để xem mặt tiền</span>
                <span className="flex items-center justify-center gap-1.5 rounded-[3px] border-2 border-white/85 px-2 py-1 text-[13px] font-bold uppercase tracking-[0.06em] text-white transition-colors display-tight group-hover:bg-white/10 group-has-[select:focus-visible]:outline-2 group-has-[select:focus-visible]:outline-offset-2 group-has-[select:focus-visible]:outline-white sm:text-[15px]">
                  {data.name}
                  <ChevronDown className="size-4 shrink-0 transition-transform group-hover:translate-y-0.5" aria-hidden="true" />
                </span>
                <select
                  value={data._id}
                  onChange={(e) => onSelect(e.target.value)}
                  className="absolute inset-0 size-full cursor-pointer appearance-none bg-white text-sm normal-case tracking-normal text-[#14213d] opacity-0"
                >
                  {groupByDistrict(options).map(([district, list]) => (
                    <optgroup key={district} label={district} className="bg-white font-semibold text-[#55607a]">
                      {list.map((o) => (
                        <option key={o._id} value={o._id} className="bg-white font-normal text-[#14213d]">
                          {o.name} ({o.vacant ? `${o.vacant} phòng trống` : 'hết phòng'})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
            ) : (
              <span className="block rounded-[3px] border-2 border-white/85 px-2 py-1 text-[13px] font-bold uppercase tracking-[0.06em] text-white display-tight sm:text-[15px]">
                {data.name}
              </span>
            )}
          </div>
        </div>
        <div className="relative rounded-t-sm border-x-[10px] border-[#2a3a66] bg-[linear-gradient(90deg,#24345e,#2b3c6b_50%,#24345e)] px-4 pb-0 pt-5 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.6)]">
          {floors.map(({ floor, rooms, start }) => (
            <div key={floor} className="relative">
              <span className="absolute -left-[38px] top-4 hidden w-6 text-right text-[11px] font-semibold text-[#8394c4] sm:block">T{floor}</span>
              <div className="grid gap-3 pb-5 sm:gap-4" style={{ gridTemplateColumns: `repeat(${perFloor}, minmax(0, 1fr))` }}>
                {rooms.map((room, i) => (
                  <Window key={room._id} room={room} index={start + i} />
                ))}
              </div>
              <div className="absolute inset-x-[-16px] bottom-1.5 h-[5px] bg-[#33467a]" aria-hidden="true" />
            </div>
          ))}
          <div className="relative flex h-16 items-end justify-center gap-4 border-t-4 border-[#33467a] pt-2" aria-hidden="true">
            <span className="mb-1 inline-flex h-6 items-stretch rounded-[3px] bg-[#1d3f8f] p-[2px]">
              <span className="flex items-center rounded-[2px] border-[1.5px] border-white/90 px-1.5 text-[11px] font-bold text-white">Số {houseNumber}</span>
            </span>
            <span className="h-14 w-24 rounded-t-[3px] border-[3px] border-b-0 border-[#0d1630] bg-[repeating-linear-gradient(90deg,#3b4a74_0_5px,#26355f_5px_9px)]" />
            <span className="mb-1 w-10" />
          </div>
        </div>
        <div className="h-3 rounded-b-md bg-[#0d1630]" aria-hidden="true" />
      </div>
      <figcaption className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[13px] text-[#b9c4e2]">
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-[2px] bg-[#ffd257] shadow-[0_0_8px_#ffd257]" aria-hidden="true" />
          Còn trống, bấm để xem
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-[2px] bg-[#3b4f86]" aria-hidden="true" />
          Đã có người ở
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-[2px] bg-[repeating-linear-gradient(-45deg,#e8b33a_0_3px,#1a2647_3px_6px)]" aria-hidden="true" />
          Đang sửa
        </span>
      </figcaption>
    </figure>
  )
}
