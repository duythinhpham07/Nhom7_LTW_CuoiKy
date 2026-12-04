import { Link } from 'react-router'
import { CalendarClock, Droplets, Home, MapPin, Phone, ReceiptText, Wrench, Zap } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useFetch } from '../../hooks/useFetch'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { assetUrl } from '../../lib/api'
import type { Contract, Invoice, MaintenanceRequest, Paged, Property, RequestStatus, Room, User } from '../../lib/types'
import { formatDate, formatNumber, formatPeriod, formatVND, relativeDays, shortMonth } from '../../lib/format'
import { RoomPlate } from '../../components/ui/RoomPlate'
import { Odometer } from '../../components/ui/Odometer'
import { ButtonLink } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { PageSpinner } from '../../components/ui/Spinner'
import { EmptyState, ErrorState } from '../../components/ui/EmptyState'
import { InvoiceStatusBadge, isOverdue } from '../../components/owner/InvoiceStatusBadge'
import { cn } from '../../components/ui/cn'

type MyContract = Contract & {
  room: Room
  property: Property
  owner: Pick<User, '_id' | 'name' | 'phone' | 'email'>
}

const UsageBars = ({ invoices, field, unit, color, title }: { invoices: Invoice[]; field: 'electric' | 'water'; unit: string; color: string; title: string }) => {
  const points = [...invoices].reverse()
  const max = Math.max(1, ...points.map((i) => i[field].used))
  const latest = points.at(-1)
  return (
    <figure>
      <figcaption className="flex items-baseline justify-between">
        <span className="text-sm font-semibold">{title}</span>
        {latest && (
          <span className="text-sm text-muted">
            Tháng {formatPeriod(latest.period)}: <b className="text-ink tnum">{formatNumber(latest[field].used)} {unit}</b>
          </span>
        )}
      </figcaption>
      <div className="mt-3 flex h-28 items-end gap-1.5" aria-hidden="true">
        {points.map((p, i) => (
          <div key={p._id} className="group relative flex h-full flex-1 flex-col justify-end">
            <span className="pointer-events-none absolute -top-7 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-1.5 py-0.5 text-[11px] font-semibold text-paper opacity-0 transition-opacity group-hover:opacity-100 tnum">
              {formatNumber(p[field].used)} {unit}
            </span>
            <span
              className={cn('block rounded-t-[4px] transition-opacity', i === points.length - 1 ? 'opacity-100' : 'opacity-45 group-hover:opacity-80')}
              style={{ height: `${Math.max(4, (p[field].used / max) * 100)}%`, background: color }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1.5 border-t border-line pt-1.5" aria-hidden="true">
        {points.map((p) => (
          <span key={p._id} className="flex-1 text-center text-[11px] text-muted">
            {shortMonth(p.period)}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {points.map((p) => (
            <tr key={p._id}>
              <th scope="row">Tháng {formatPeriod(p.period)}</th>
              <td>
                {p[field].used} {unit}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

const MyRoomPage = () => {
  useDocumentTitle('Phòng của tôi')
  const { user } = useAuth()
  const { data, loading, error, refetch } = useFetch<{ contract: MyContract | null }>('/contracts/me')
  const invoices = useFetch<Paged<Invoice>>('/invoices', { limit: 6, sort: 'period', order: 'desc' })
  const requests = useFetch<Paged<MaintenanceRequest> & { counts: Record<RequestStatus, number> }>('/requests', { limit: 3 })

  if (loading && !data) return <PageSpinner />
  if (error) return <ErrorState message={error.message} onRetry={refetch} />

  const contract = data?.contract
  if (!contract) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <EmptyState
          icon={<Home />}
          title="Bạn chưa có hợp đồng thuê nào"
          description="Khi chủ trọ tạo hợp đồng bằng email hoặc số điện thoại của bạn, thông tin phòng và hóa đơn sẽ hiện ở đây."
          action={<ButtonLink to="/">Tìm phòng trống</ButtonLink>}
        />
      </div>
    )
  }

  const latest = invoices.data?.items[0]
  const unpaidTotal = invoices.data?.items.filter((i) => i.status === 'unpaid').reduce((s, i) => s + i.total, 0) ?? 0
  const start = new Date(contract.startDate).getTime()
  const end = new Date(contract.endDate).getTime()
  const progress = Math.min(1, Math.max(0, (Date.now() - start) / (end - start)))
  const cover = contract.room.images?.[0]
  const openRequests = requests.data ? requests.data.counts.new + requests.data.counts.in_progress : 0

  return (
    <div className="flex flex-col gap-6">
      <section className="relative overflow-hidden rounded-sheet bg-night text-white">
        {cover && <img src={assetUrl(cover)} alt="" className="absolute inset-0 size-full object-cover opacity-30" />}
        <div className="absolute inset-0 bg-gradient-to-r from-night via-night/90 to-night/40" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 p-6 sm:p-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm opacity-75">Chào {user?.name.split(' ').at(-1)}, đây là phòng của bạn</p>
            <div className="mt-3 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
              <RoomPlate code={contract.room.code} size="xl" />
              <div>
                <h1 className="text-[26px] font-bold leading-tight sm:text-[32px]">{contract.property.name}</h1>
                <p className="mt-1 flex items-start gap-1.5 text-sm opacity-80">
                  <MapPin className="mt-0.5 size-4 shrink-0" /> {contract.property.address}
                </p>
              </div>
            </div>
          </div>
          <dl className="grid grid-cols-3 gap-4 text-sm sm:gap-6">
            <div>
              <dt className="opacity-70">Giá thuê</dt>
              <dd className="whitespace-nowrap font-bold tnum">{formatVND(contract.rent)}</dd>
            </div>
            <div>
              <dt className="opacity-70">Diện tích</dt>
              <dd className="font-bold tnum">{contract.room.area} m²</dd>
            </div>
            <div>
              <dt className="opacity-70">Số người</dt>
              <dd className="font-bold tnum">{contract.occupants}</dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <Card className={cn('flex flex-col p-5 sm:p-6', latest && isOverdue(latest) && 'border-debt/50')}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold text-muted">
                <ReceiptText className="size-4" /> Hóa đơn mới nhất
              </p>
              {latest && <p className="mt-1 text-lg font-bold">Tháng {formatPeriod(latest.period)}</p>}
            </div>
            {latest && <InvoiceStatusBadge invoice={latest} payer />}
          </div>
          {latest ? (
            <>
              <p className="display-tight mt-4 text-[44px] font-bold leading-none tnum">{formatVND(latest.total)}</p>
              <p className="mt-2 text-sm text-muted">
                {latest.status === 'paid' ? `Đã thanh toán ngày ${formatDate(latest.paidAt)}` : `Hạn đóng ${formatDate(latest.dueDate)} (${relativeDays(latest.dueDate)})`}
              </p>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-sunken p-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-volt">
                    <Zap className="size-3.5" /> Công tơ điện
                  </p>
                  <Odometer value={latest.electric.new} digits={5} size="sm" className="mt-2" />
                </div>
                <div className="rounded-xl bg-sunken p-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-water">
                    <Droplets className="size-3.5" /> Đồng hồ nước
                  </p>
                  <Odometer value={latest.water.new} digits={4} size="sm" className="mt-2" />
                </div>
              </div>
              <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
                <ButtonLink to={`/toi/hoa-don/${latest._id}`}>Xem chi tiết</ButtonLink>
                {unpaidTotal > latest.total && latest.status === 'unpaid' && (
                  <Link to="/toi/hoa-don" className="text-sm font-semibold text-debt hover:underline">
                    Tổng còn nợ {formatVND(unpaidTotal)}
                  </Link>
                )}
              </div>
            </>
          ) : (
            <p className="mt-4 text-sm text-muted">Chưa có hóa đơn nào. Hóa đơn đầu tiên được phát hành sau khi chủ trọ ghi chỉ số cuối tháng.</p>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <p className="flex items-center gap-2 text-sm font-semibold text-muted">
            <Zap className="size-4" /> Điện nước 6 tháng gần đây
          </p>
          {invoices.data && invoices.data.items.length > 1 ? (
            <div className="mt-5 flex flex-col gap-7">
              <UsageBars invoices={invoices.data.items} field="electric" unit="kWh" color="var(--series-2)" title="Điện tiêu thụ" />
              <UsageBars invoices={invoices.data.items} field="water" unit="m³" color="var(--series-3)" title="Nước tiêu thụ" />
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted">Cần ít nhất hai tháng hóa đơn để so sánh.</p>
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-muted">
            <CalendarClock className="size-4" /> Hợp đồng {contract.code}
          </p>
          <p className="mt-3 text-sm tnum">
            {formatDate(contract.startDate)} – <b>{formatDate(contract.endDate)}</b>
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
            <span className="block h-full rounded-full bg-plate" style={{ width: `${progress * 100}%` }} />
          </div>
          <p className="mt-2 text-xs text-muted">Hết hạn {relativeDays(contract.endDate)}. Tiền cọc {formatVND(contract.deposit)}.</p>
        </Card>
        <Card className="p-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-muted">
            <Phone className="size-4" /> Chủ trọ
          </p>
          <p className="mt-3 font-semibold">{contract.owner.name}</p>
          <a href={`tel:${contract.owner.phone}`} className="text-sm font-semibold text-plate hover:underline tnum">
            {contract.owner.phone}
          </a>
          {contract.property.bankInfo && <p className="mt-2 text-xs text-muted">{contract.property.bankInfo}</p>}
        </Card>
        <Card>
          <CardHeader
            title="Sửa chữa"
            description={openRequests ? `${openRequests} yêu cầu chưa xong` : 'Không có yêu cầu nào đang chờ'}
            action={
              <ButtonLink to="/toi/sua-chua?moi=1" size="sm" variant="secondary" icon={<Wrench className="size-4" />}>
                Báo hỏng
              </ButtonLink>
            }
          />
          <ul className="mt-2 divide-y divide-line">
            {requests.data?.items.map((r) => (
              <li key={r._id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                <span className="truncate">{r.title}</span>
                <span className={cn('shrink-0 text-xs font-semibold', r.status === 'done' ? 'text-ok' : r.status === 'in_progress' ? 'text-wait' : 'text-debt')}>
                  {r.status === 'done' ? 'Xong' : r.status === 'in_progress' ? 'Đang xử lý' : 'Mới'}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}

export default MyRoomPage
