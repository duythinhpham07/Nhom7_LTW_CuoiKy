import { Link, useParams } from 'react-router'
import { ArrowLeft, Building2, Check, Layers, MapPin, Maximize2, UsersRound, CalendarClock } from 'lucide-react'
import { useFetch } from '../../hooks/useFetch'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import type { Listing } from '../../lib/types'
import { formatNumber, formatVND } from '../../lib/format'
import { NearSchools } from '../../components/rooms/NearSchools'
import { Gallery } from '../../components/rooms/Gallery'
import { CostEstimator } from '../../components/rooms/CostEstimator'
import { ContactForm } from '../../components/rooms/ContactForm'
import { RoomCard } from '../../components/rooms/RoomCard'
import { RoomPlate } from '../../components/ui/RoomPlate'
import { ButtonLink } from '../../components/ui/Button'
import { PageSpinner } from '../../components/ui/Spinner'

const ListingDetailPage = () => {
  const { id } = useParams()
  const { data, loading, error } = useFetch<{ room: Listing; similar: Listing[] }>(id ? `/listings/${id}` : null)
  const room = data?.room
  useDocumentTitle(room ? `Phòng ${room.code} – ${room.property.name}` : 'Chi tiết phòng')

  if (loading && !data) return <PageSpinner label="Đang mở phòng" />

  if (error || !room || !data) {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
        <RoomPlate code="—" size="xl" muted />
        <h1 className="mt-8 text-3xl font-bold">Phòng này đã có người thuê</h1>
        <p className="mt-3 text-muted">{error?.message ?? 'Không tìm thấy phòng.'} Các phòng tương tự vẫn đang trống ở trang tìm phòng.</p>
        <ButtonLink to="/" className="mt-8">
          Xem phòng còn trống
        </ButtonLink>
      </section>
    )
  }

  const { property } = room
  const facts = [
    { icon: Maximize2, label: 'Diện tích', value: `${room.area} m²` },
    { icon: Layers, label: 'Tầng', value: `Tầng ${room.floor}` },
    { icon: UsersRound, label: 'Ở tối đa', value: `${room.maxPeople} người` },
    { icon: CalendarClock, label: 'Hạn đóng tiền', value: `Ngày ${property.paymentDay ?? 5} hằng tháng` },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <Link to="/" className="inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-4" />
        Tất cả phòng trống
      </Link>

      <div className="mt-4 flex items-start gap-4">
        <RoomPlate code={room.code} size="lg" />
        <div className="min-w-0">
          <h1 className="text-[28px] font-bold sm:text-[36px]">{property.name}</h1>
          <p className="mt-1 flex items-start gap-1.5 text-[15px] text-muted">
            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {property.address}
          </p>
        </div>
      </div>

      <div className="mt-6">
        <Gallery images={room.images} alt={`Phòng ${room.code}`} />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px] lg:gap-10">
        <div className="flex min-w-0 flex-col gap-10">
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-4">
            {facts.map(({ icon: Icon, label, value }) => (
              <div key={label} className="bg-surface px-4 py-4">
                <dt className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                  <Icon className="size-3.5" aria-hidden="true" />
                  {label}
                </dt>
                <dd className="mt-1 text-[16px] font-bold">{value}</dd>
              </div>
            ))}
          </dl>

          <NearSchools schools={property.nearSchools ?? []} />

          <section>
            <h2 className="text-xl font-bold">Về phòng này</h2>
            <p className="mt-3 max-w-[68ch] text-[15.5px] leading-relaxed text-ink-2">{room.description || 'Chủ trọ chưa viết mô tả.'}</p>
            {property.description && <p className="mt-3 max-w-[68ch] text-[15.5px] leading-relaxed text-ink-2">{property.description}</p>}
          </section>

          <section>
            <h2 className="text-xl font-bold">Tiện ích</h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
              {room.amenities.map((amenity) => (
                <li key={amenity} className="flex items-center gap-2.5 text-[15px]">
                  <span className="flex size-6 items-center justify-center rounded-full bg-ok-soft text-ok" aria-hidden="true">
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                  {amenity}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold">Bảng giá</h2>
            <div className="mt-4 overflow-hidden rounded-card border border-line">
              <table className="w-full text-[15px]">
                <caption className="sr-only">Bảng giá phòng và dịch vụ</caption>
                <tbody className="divide-y divide-line bg-surface">
                  <tr>
                    <th scope="row" className="px-4 py-3 text-left font-medium text-ink-2">Tiền phòng</th>
                    <td className="px-4 py-3 text-right font-bold tnum">{formatVND(room.price)} / tháng</td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-4 py-3 text-left font-medium text-ink-2">Điện</th>
                    <td className="px-4 py-3 text-right font-bold tnum">
                      {property.electricMode === 'tiered' ? 'Giá bậc thang EVN' : `${formatNumber(property.electricPrice)} đ / kWh`}
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-4 py-3 text-left font-medium text-ink-2">Nước</th>
                    <td className="px-4 py-3 text-right font-bold tnum">{formatNumber(property.waterPrice)} đ / m³</td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-4 py-3 text-left font-medium text-ink-2">Phí dịch vụ (rác, wifi, vệ sinh)</th>
                    <td className="px-4 py-3 text-right font-bold tnum">{formatVND(property.serviceFee)} / tháng</td>
                  </tr>
                  <tr className="bg-surface-2">
                    <th scope="row" className="px-4 py-3 text-left font-medium text-ink-2">Tiền cọc</th>
                    <td className="px-4 py-3 text-right font-bold">1 tháng tiền phòng</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <CostEstimator room={room} />
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-sheet border border-line bg-surface p-5 shadow-[0_20px_50px_-30px_rgb(20_33_61/0.4)] sm:p-6">
            <p className="display-tight text-[40px] font-bold leading-none">
              {(room.price / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}
              <span className="ml-1.5 font-sans text-base font-semibold text-muted">triệu/tháng</span>
            </p>
            {property.owner?.name && (
              <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
                <Building2 className="size-4" aria-hidden="true" />
                Chủ trọ {property.owner.name}
              </p>
            )}
            <div className="my-5 h-px bg-line" />
            <h2 className="mb-4 text-lg font-bold">Hẹn xem phòng</h2>
            <ContactForm roomId={room._id} roomCode={room.code} />
          </div>
        </aside>
      </div>

      {data.similar.length > 0 && (
        <section className="mt-16" aria-labelledby="similar-title">
          <h2 id="similar-title" className="text-2xl font-bold">
            Phòng cùng tầm giá
          </h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.similar.map((item) => (
              <RoomCard key={item._id} room={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

export default ListingDetailPage
