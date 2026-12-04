import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { ArrowUpRight, BellRing, CalendarClock, ClipboardList, PhoneIncoming, Wrench } from 'lucide-react'
import { useFetch } from '../../hooks/useFetch'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../lib/api'
import type { Debtor, Overview, RevenuePoint } from '../../lib/types'
import { formatDate, formatPeriod, formatVND, periodLabel, relativeDays } from '../../lib/format'
import { Card, CardHeader } from '../../components/ui/Card'
import { RoomPlate } from '../../components/ui/RoomPlate'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Skeleton } from '../../components/ui/Skeleton'
import { EmptyState, ErrorState } from '../../components/ui/EmptyState'
import { RevenueChart } from '../../components/owner/RevenueChart'

interface OccupancyRow {
  _id: string
  property: { _id: string; name: string }
  total: number
  occupied: number
  vacant: number
  maintenance: number
  rate: number
}

const greeting = () => {
  const hour = new Date().getHours()
  if (hour < 11) return 'Chào buổi sáng'
  if (hour < 14) return 'Chào buổi trưa'
  if (hour < 18) return 'Chào buổi chiều'
  return 'Chào buổi tối'
}

const DashboardPage = () => {
  useDocumentTitle('Tổng quan')
  const { user } = useAuth()
  const overview = useFetch<Overview>('/stats/overview')
  const revenue = useFetch<{ series: RevenuePoint[] }>('/stats/revenue', { months: 12 })
  const debtors = useFetch<{ items: Debtor[]; totalAmount: number }>('/stats/debtors')
  const occupancy = useFetch<{ items: OccupancyRow[] }>('/stats/occupancy')
  const [reminding, setReminding] = useState(false)

  const o = overview.data
  const collectedRate = o && o.money.lastBilled ? o.money.lastCollected / o.money.lastBilled : 0

  const remindAll = async () => {
    setReminding(true)
    try {
      const result = await api.post<{ message: string; previewUrl?: string }>('/invoices/reminders')
      toast.success(result.message, {
        description: result.previewUrl ? 'Email thử nghiệm, bấm để xem nội dung.' : undefined,
        action: result.previewUrl ? { label: 'Xem email', onClick: () => window.open(result.previewUrl, '_blank', 'noopener') } : undefined,
      })
      overview.refetch()
    } catch (error) {
      toast.error((error as Error).message)
    } finally {
      setReminding(false)
    }
  }

  if (overview.error) return <ErrorState message={overview.error.message} onRetry={overview.refetch} />

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold text-muted">{o ? periodLabel(o.period) : ' '}</p>
          <h1 className="mt-1 text-[30px] font-bold sm:text-[34px]">
            {greeting()}, {user?.name.split(' ').slice(-1)[0]}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink to="/quan-ly/hop-dong/moi" variant="secondary">
            Tạo hợp đồng
          </ButtonLink>
          <ButtonLink to="/quan-ly/dien-nuoc" icon={<ClipboardList className="size-4" />}>
            Nhập chỉ số {o ? `tháng ${formatPeriod(o.lastPeriod)}` : ''}
          </ButtonLink>
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="overflow-hidden xl:col-span-7">
          <div className="grid gap-6 p-5 sm:grid-cols-[1fr_auto] sm:p-6">
            <div>
              <p className="text-sm font-semibold text-muted">Còn phải thu</p>
              {o ? (
                <p className="display-tight mt-1 text-[44px] font-bold leading-none text-debt tnum sm:text-[52px]">{formatVND(o.money.unpaidTotal)}</p>
              ) : (
                <Skeleton className="mt-2 h-12 w-64" />
              )}
              <p className="mt-2 text-sm text-ink-2">
                {o ? (
                  o.money.overdueCount > 0 ? (
                    <>
                      {debtors.data?.items.length ?? 0} phòng còn nợ, <b className="text-debt">{o.money.overdueCount} hóa đơn đã quá hạn</b>
                    </>
                  ) : (
                    'Không có hóa đơn quá hạn'
                  )
                ) : (
                  ' '
                )}
              </p>
            </div>
            <div className="flex items-start gap-2 sm:flex-col sm:items-end">
              <Button variant="danger" size="sm" icon={<BellRing className="size-4" />} onClick={remindAll} loading={reminding} disabled={!o?.money.overdueCount}>
                Nhắc tất cả qua email
              </Button>
              <ButtonLink to="/quan-ly/hoa-don?trang-thai=overdue" variant="ghost" size="sm" iconRight={<ArrowUpRight className="size-4" />}>
                Xem hóa đơn nợ
              </ButtonLink>
            </div>
          </div>
          <div className="border-t border-line">
            {debtors.loading && !debtors.data ? (
              <div className="space-y-2 p-5">
                <Skeleton className="h-10" />
                <Skeleton className="h-10" />
              </div>
            ) : debtors.data?.items.length ? (
              <ul className="divide-y divide-line">
                {debtors.data.items.slice(0, 5).map((d) => (
                  <li key={d._id}>
                    <Link
                      to={`/quan-ly/hoa-don?q=${encodeURIComponent(d.room.code)}&trang-thai=unpaid`}
                      className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-2 sm:px-6"
                    >
                      <RoomPlate code={d.room.code} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{d.tenant.name}</p>
                        <p className="truncate text-xs text-muted">
                          {d.property.name}, {d.invoiceCount} hóa đơn ({d.periods.map(formatPeriod).join(', ')})
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold tnum">{formatVND(d.amount)}</p>
                        <p className={d.daysOverdue > 0 ? 'text-xs font-semibold text-debt' : 'text-xs text-muted'}>
                          {d.daysOverdue > 0 ? `Quá hạn ${d.daysOverdue} ngày` : 'Chưa đến hạn'}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-6 py-6 text-sm text-muted">Tất cả các phòng đã đóng đủ tiền.</p>
            )}
          </div>
        </Card>

        <div className="grid gap-6 sm:grid-cols-2 xl:col-span-5 xl:grid-cols-1">
          <Card className="p-5 sm:p-6">
            <p className="text-sm font-semibold text-muted">Phòng đang cho thuê</p>
            {o ? (
              <p className="mt-1 flex items-baseline gap-2">
                <span className="display-tight text-[40px] font-bold leading-none tnum">{o.rooms.occupied}</span>
                <span className="text-lg font-semibold text-muted tnum">/ {o.rooms.total} phòng</span>
              </p>
            ) : (
              <Skeleton className="mt-2 h-10 w-40" />
            )}
            <div className="mt-4 flex flex-col gap-3">
              {occupancy.data?.items.map((row) => (
                <div key={row._id}>
                  <div className="mb-1.5 flex justify-between text-[13px]">
                    <Link to={`/quan-ly/day-tro/${row.property._id}`} className="font-semibold hover:text-plate">
                      {row.property.name}
                    </Link>
                    <span className="text-muted tnum">
                      {row.occupied}/{row.total}
                      {row.vacant > 0 && <span className="text-ok">, {row.vacant} trống</span>}
                    </span>
                  </div>
                  <div className="flex h-2.5 gap-[2px] overflow-hidden rounded-full" aria-hidden="true">
                    <span className="bg-plate" style={{ width: `${(row.occupied / row.total) * 100}%` }} />
                    {row.vacant > 0 && <span className="bg-ok" style={{ width: `${(row.vacant / row.total) * 100}%` }} />}
                    {row.maintenance > 0 && <span className="bg-wait" style={{ width: `${(row.maintenance / row.total) * 100}%` }} />}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-plate" />Đang thuê</span>
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-ok" />Trống {o?.rooms.vacant}</span>
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-wait" />Đang sửa {o?.rooms.maintenance}</span>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <p className="text-sm font-semibold text-muted">Thu tiền {o ? `tháng ${formatPeriod(o.lastPeriod)}` : ''}</p>
            {o ? (
              <>
                <p className="mt-1 flex items-baseline gap-2">
                  <span className="display-tight text-[40px] font-bold leading-none tnum">{Math.round(collectedRate * 100)}%</span>
                  <span className="text-sm text-muted">đã thu</span>
                </p>
                <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-valuenow={Math.round(collectedRate * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Tỷ lệ đã thu">
                  <div className="h-full rounded-full bg-ok" style={{ width: `${collectedRate * 100}%` }} />
                </div>
                <p className="mt-2 text-[13px] text-muted tnum">
                  {formatVND(o.money.lastCollected)} trên {formatVND(o.money.lastBilled)}
                </p>
                {o.money.lastBilled === 0 && (
                  <p className="mt-2 text-[13px] font-semibold text-wait">Chưa phát hành hóa đơn tháng này.</p>
                )}
              </>
            ) : (
              <Skeleton className="mt-2 h-16" />
            )}
          </Card>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="p-5 sm:p-6 xl:col-span-8">
          <h2 className="mb-4 text-[17px] font-bold">Doanh thu 12 tháng</h2>
          {revenue.data ? <RevenueChart data={revenue.data.series} /> : <Skeleton className="h-[360px]" />}
        </Card>

        <div className="flex flex-col gap-6 xl:col-span-4">
          <Card>
            <CardHeader title="Cần xử lý" />
            <ul className="mt-3 divide-y divide-line">
              <TodoRow to="/quan-ly/sua-chua" icon={<Wrench className="size-4" />} label="Yêu cầu sửa chữa chưa xong" count={o?.openRequests} tone="text-wait" />
              <TodoRow to="/quan-ly/lien-he" icon={<PhoneIncoming className="size-4" />} label="Khách hỏi phòng chưa gọi lại" count={o?.newLeads} tone="text-debt" />
              <TodoRow to="/quan-ly/hop-dong" icon={<CalendarClock className="size-4" />} label="Hợp đồng sắp hết hạn" count={o?.expiringContracts.length} tone="text-plate" />
            </ul>
          </Card>

          <Card className="flex-1">
            <CardHeader title="Hợp đồng sắp hết hạn" description="Trong 30 ngày tới" />
            {o && o.expiringContracts.length > 0 ? (
              <ul className="mt-3 divide-y divide-line">
                {o.expiringContracts.map((c) => (
                  <li key={c._id}>
                    <Link to={`/quan-ly/hop-dong/${c._id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-2">
                      <RoomPlate code={c.room.code} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{c.tenant.name}</p>
                        <p className="text-xs text-muted">Hết hạn {formatDate(c.endDate)}</p>
                      </div>
                      <span className="text-xs font-semibold text-wait">{relativeDays(c.endDate)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-5">
                <EmptyState title="Không có hợp đồng nào" description="Chưa có hợp đồng hết hạn trong 30 ngày tới." className="py-6" />
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}

const TodoRow = ({ to, icon, label, count, tone }: { to: string; icon: ReactNode; label: string; count?: number; tone: string }) => (
  <li>
    <Link to={to} className="flex items-center gap-3 px-5 py-3 text-sm hover:bg-surface-2">
      <span className={`flex size-8 items-center justify-center rounded-lg bg-sunken ${tone}`}>{icon}</span>
      <span className="flex-1 font-medium">{label}</span>
      <span className="text-lg font-bold tnum">{count ?? '–'}</span>
    </Link>
  </li>
)

export default DashboardPage
