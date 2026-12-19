import { memo } from 'react'
import { Link } from 'react-router'
import { GraduationCap, MapPin, Maximize2, UsersRound, Zap, Droplets } from 'lucide-react'
import type { Listing } from '../../lib/types'
import { assetUrl } from '../../lib/api'
import { formatDistance, formatNumber } from '../../lib/format'
import { UNIVERSITY_SHORT } from '../../lib/constants'
import { RoomPlate } from '../ui/RoomPlate'

const priceParts = (price: number) => {
  const million = price / 1_000_000
  return million.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
}

export const RoomCard = memo(({ room }: { room: Listing }) => {
  const cover = room.images[0]
  const extra = room.amenities.length - 3
  const nearest = [...(room.property.nearSchools ?? [])].sort((a, b) => a.distance - b.distance)[0]
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-card border border-line bg-surface transition-[border-color,box-shadow] hover:border-line-strong hover:shadow-[0_12px_32px_-16px_rgb(20_33_61/0.35)]">
      <div className="relative aspect-[4/3] overflow-hidden bg-sunken">
        {cover ? (
          <img src={assetUrl(cover)} alt={`Ảnh phòng ${room.code}`} loading="lazy" className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center text-sm text-muted">Chưa có ảnh</div>
        )}
        <div className="absolute bottom-3 left-3">
          <RoomPlate code={room.code} size="md" />
        </div>
        {room.images.length > 1 && (
          <span className="absolute right-3 top-3 rounded-full bg-ink/65 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
            {room.images.length} ảnh
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="display-tight text-[26px] font-bold leading-none text-ink">
            {priceParts(room.price)}
            <span className="ml-1 font-sans text-sm font-semibold text-muted">triệu/tháng</span>
          </p>
        </div>
        <h3 className="mt-2 font-sans text-[15px] font-semibold leading-snug">
          <Link to={`/phong/${room._id}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {room.property.name}
          </Link>
        </h3>
        {nearest && (
          <p className="mt-2 flex items-center gap-1.5 text-[13.5px] text-ink" title={nearest.name}>
            <GraduationCap className="size-4 shrink-0 text-plate" aria-hidden="true" />
            <span className="truncate">
              <span className="font-semibold tnum">{formatDistance(nearest.distance)}</span> tới{' '}
              <span className="font-semibold">{UNIVERSITY_SHORT[nearest.name] ?? nearest.name}</span>
            </span>
          </p>
        )}
        <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted">
          <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{room.property.district}</span>
        </p>
        <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-2">
          <div className="flex items-center gap-1.5">
            <dt className="sr-only">Diện tích</dt>
            <Maximize2 className="size-3.5 text-muted" aria-hidden="true" />
            <dd className="tnum">{room.area} m²</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <dt className="sr-only">Số người tối đa</dt>
            <UsersRound className="size-3.5 text-muted" aria-hidden="true" />
            <dd>Tối đa {room.maxPeople} người</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <dt className="sr-only">Tầng</dt>
            <dd>Tầng {room.floor}</dd>
          </div>
        </dl>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {room.amenities.slice(0, 3).map((amenity) => (
            <span key={amenity} className="rounded-md bg-sunken px-2 py-0.5 text-xs font-medium text-ink-2">
              {amenity}
            </span>
          ))}
          {extra > 0 && <span className="rounded-md px-1 py-0.5 text-xs font-medium text-muted">+{extra} tiện ích</span>}
        </div>
        <div className="mt-auto flex items-center gap-4 border-t border-line pt-3 text-[12.5px] text-muted [margin-top:max(1rem,auto)]">
          <span className="inline-flex items-center gap-1">
            <Zap className="size-3.5 text-volt" aria-hidden="true" />
            {room.property.electricMode === 'tiered' ? 'Điện giá EVN' : `Điện ${formatNumber(room.property.electricPrice)}đ/kWh`}
          </span>
          <span className="inline-flex items-center gap-1">
            <Droplets className="size-3.5 text-water" aria-hidden="true" />
            Nước {formatNumber(room.property.waterPrice / 1000)}k/m³
          </span>
        </div>
      </div>
    </article>
  )
})
RoomCard.displayName = 'RoomCard'

export const RoomCardSkeleton = () => (
  <div className="overflow-hidden rounded-card border border-line bg-surface" aria-hidden="true">
    <div className="aspect-[4/3] animate-pulse bg-sunken" />
    <div className="space-y-3 p-4">
      <div className="h-7 w-32 animate-pulse rounded bg-sunken" />
      <div className="h-4 w-48 animate-pulse rounded bg-sunken" />
      <div className="h-4 w-40 animate-pulse rounded bg-sunken" />
    </div>
  </div>
)
