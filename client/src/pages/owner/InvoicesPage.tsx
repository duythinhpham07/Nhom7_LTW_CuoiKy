import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { ArrowDown, ArrowUp, ArrowUpDown, BellRing, Download, ReceiptText, Search } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '../../store'
import { fetchInvoices, payInvoice, setFilter, toggleSort, unpayInvoice, type InvoiceFilters } from '../../store/invoicesSlice'
import { useFetch } from '../../hooks/useFetch'
import { useDebounce } from '../../hooks/useDebounce'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { api, downloadPdf } from '../../lib/api'
import type { Invoice, Property } from '../../lib/types'
import { currentPeriod, formatDate, formatPeriod, formatVND, periodLabel, shiftPeriod } from '../../lib/format'
import { PageHeader } from '../../components/ui/PageHeader'
import { RoomPlate } from '../../components/ui/RoomPlate'
import { InvoiceStatusBadge } from '../../components/owner/InvoiceStatusBadge'
import { Button, IconButton } from '../../components/ui/Button'
import { Select } from '../../components/ui/Field'
import { Segmented } from '../../components/ui/Segmented'
import { Pagination } from '../../components/ui/Pagination'
import { EmptyState, ErrorState } from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/ui/Skeleton'
import { PayDialog } from '../../components/owner/PayDialog'
import { cn } from '../../components/ui/cn'

const SortHeader = ({ field, label, align = 'left' }: { field: InvoiceFilters['sort']; label: string; align?: 'left' | 'right' }) => {
  const dispatch = useAppDispatch()
  const { sort, order } = useAppSelector((s) => s.invoices.filters)
  const active = sort === field
  const Icon = active ? (order === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown
  return (
    <th scope="col" aria-sort={active ? (order === 'asc' ? 'ascending' : 'descending') : 'none'} className={cn('px-4 py-3 font-semibold', align === 'right' && 'text-right')}>
      <button
        type="button"
        onClick={() => dispatch(toggleSort(field))}
        className={cn('inline-flex items-center gap-1 rounded hover:text-ink', active && 'text-ink', align === 'right' && 'flex-row-reverse')}
      >
        {label}
        <Icon className={cn('size-3.5', !active && 'opacity-40')} />
      </button>
    </th>
  )
}

const PERIODS = Array.from({ length: 12 }, (_, i) => shiftPeriod(currentPeriod(), -i))

const InvoicesPage = () => {
  useDocumentTitle('Hóa đơn')
  const dispatch = useAppDispatch()
  const { items, pagination, summary, filters, status, error, busyId } = useAppSelector((s) => s.invoices)
  const [params, setParams] = useSearchParams()
  const [keyword, setKeyword] = useState(filters.q)
  const debounced = useDebounce(keyword.trim(), 350)
  const [paying, setPaying] = useState<Invoice | null>(null)
  const [reminding, setReminding] = useState<string | null>(null)
  const { data: properties } = useFetch<{ items: Property[] }>('/properties')
  const appliedUrl = useRef(false)

  useEffect(() => {
    if (appliedUrl.current) return
    appliedUrl.current = true
    const fromUrl: Partial<InvoiceFilters> = {}
    const st = params.get('trang-thai')
    if (st === 'unpaid' || st === 'paid' || st === 'overdue') fromUrl.status = st
    if (params.get('ky')) fromUrl.period = params.get('ky')!
    if (params.get('q') !== null) {
      fromUrl.q = params.get('q')!
      setKeyword(fromUrl.q)
    }
    if (Object.keys(fromUrl).length) {
      dispatch(setFilter(fromUrl))
      setParams({}, { replace: true })
    }
  }, [dispatch, params, setParams])

  const lastDebounced = useRef(debounced)
  useEffect(() => {
    if (lastDebounced.current === debounced) return
    lastDebounced.current = debounced
    dispatch(setFilter({ q: debounced }))
  }, [debounced, dispatch])

  useEffect(() => {
    const promise = dispatch(fetchInvoices())
    return () => promise.abort()
  }, [dispatch, filters])

  const confirmPay = async (method: 'cash' | 'transfer') => {
    if (!paying) return
    const invoice = paying
    const result = await dispatch(payInvoice({ id: invoice._id, paymentMethod: method }))
    setPaying(null)
    if (payInvoice.fulfilled.match(result)) {
      toast.success(`Đã thu ${formatVND(invoice.total)} phòng ${invoice.room.code}`, {
        action: {
          label: 'Hoàn tác',
          onClick: async () => {
            const undo = await dispatch(unpayInvoice(invoice._id))
            if (unpayInvoice.fulfilled.match(undo)) toast.info(`Đã chuyển hóa đơn ${invoice.room.code} về chưa thu`)
          },
        },
      })
    } else toast.error(result.payload ?? 'Không cập nhật được')
  }

  const remind = async (invoice: Invoice) => {
    setReminding(invoice._id)
    try {
      const result = await api.post<{ message: string; previewUrl?: string }>(`/invoices/${invoice._id}/reminders`)
      toast.success(result.message, {
        action: result.previewUrl ? { label: 'Xem email', onClick: () => window.open(result.previewUrl, '_blank', 'noopener') } : undefined,
      })
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setReminding(null)
    }
  }

  const pdf = async (invoice: Invoice) => {
    try {
      await downloadPdf(invoice._id, invoice.code)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const statusOptions = [
    { value: '' as const, label: 'Tất cả' },
    { value: 'unpaid' as const, label: 'Chưa thu' },
    { value: 'overdue' as const, label: 'Quá hạn' },
    { value: 'paid' as const, label: 'Đã thu' },
  ]

  return (
    <div>
      <PageHeader
        title="Hóa đơn"
        description="Hóa đơn được tạo từ trang Điện nước. Bấm vào mã để xem chi tiết từng khoản."
        actions={
          <Button
            variant="secondary"
            icon={<BellRing className="size-4" />}
            onClick={async () => {
              try {
                const result = await api.post<{ message: string; previewUrl?: string }>('/invoices/reminders')
                toast.success(result.message, {
                  action: result.previewUrl ? { label: 'Xem email', onClick: () => window.open(result.previewUrl, '_blank', 'noopener') } : undefined,
                })
              } catch (err) {
                toast.error((err as Error).message)
              }
            }}
          >
            Nhắc phòng quá hạn
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-3 overflow-hidden rounded-card border border-line bg-surface">
        {[
          { label: 'Tổng tiền', value: summary.amount, tone: 'text-ink' },
          { label: 'Đã thu', value: summary.paid, tone: 'text-ok' },
          { label: 'Chưa thu', value: summary.unpaid, tone: 'text-debt' },
        ].map((item, i) => (
          <div key={item.label} className={cn('px-4 py-4 sm:px-6', i > 0 && 'border-l border-line')}>
            <p className="text-xs font-semibold text-muted sm:text-sm">{item.label}</p>
            <p className={cn('mt-0.5 text-[17px] font-bold tnum sm:text-2xl', item.tone)}>{formatVND(item.value)}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <label htmlFor="invoice-search" className="sr-only">
            Tìm hóa đơn
          </label>
          <input
            id="invoice-search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Mã hóa đơn, phòng, người thuê"
            className="h-10 w-full rounded-field border border-line-strong bg-surface pl-9 pr-3 text-sm focus:border-plate focus:outline-none focus:ring-3 focus:ring-plate/20"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented label="Lọc trạng thái" value={filters.status} onChange={(v) => dispatch(setFilter({ status: v }))} options={statusOptions} />
          <label htmlFor="invoice-period" className="sr-only">
            Kỳ hóa đơn
          </label>
          <Select id="invoice-period" value={filters.period} onChange={(e) => dispatch(setFilter({ period: e.target.value }))} className="h-10 w-auto text-sm">
            <option value="">Mọi tháng</option>
            {PERIODS.map((p) => (
              <option key={p} value={p}>
                {periodLabel(p)}
              </option>
            ))}
          </Select>
          <label htmlFor="invoice-property" className="sr-only">
            Dãy trọ
          </label>
          <Select id="invoice-property" value={filters.property} onChange={(e) => dispatch(setFilter({ property: e.target.value }))} className="h-10 w-auto text-sm">
            <option value="">Mọi dãy trọ</option>
            {properties?.items.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => dispatch(fetchInvoices())} />
      ) : status === 'loading' && !items.length ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<ReceiptText />}
          title="Không có hóa đơn nào"
          description="Thử đổi bộ lọc, hoặc vào trang Điện nước để nhập chỉ số và phát hành hóa đơn tháng mới."
        />
      ) : (
        <>
          <div className={cn('scrollbar-thin relative hidden overflow-x-auto rounded-card border border-line bg-surface md:block', status === 'loading' && 'opacity-60')}>
            <table className="w-full min-w-[820px] text-sm">
              <caption className="sr-only">Danh sách hóa đơn</caption>
              <thead className="border-b border-line bg-surface-2 text-left text-[12.5px] text-muted">
                <tr>
                  <SortHeader field="room" label="Phòng" />
                  <SortHeader field="period" label="Tháng" />
                  <SortHeader field="total" label="Tổng tiền" align="right" />
                  <SortHeader field="dueDate" label="Hạn đóng" />
                  <th scope="col" className="px-4 py-3 font-semibold">Trạng thái</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((invoice) => (
                  <tr key={invoice._id} className="transition-colors hover:bg-surface-2">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <RoomPlate code={invoice.room.code} size="sm" />
                        <div className="min-w-0">
                          <Link to={`/quan-ly/hoa-don/${invoice._id}`} className="block truncate font-semibold hover:text-plate">
                            {invoice.tenant.name}
                          </Link>
                          <p className="truncate text-xs text-muted">{invoice.property.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 tnum">{formatPeriod(invoice.period)}</td>
                    <td className="px-4 py-3 text-right font-bold tnum">{formatVND(invoice.total)}</td>
                    <td className="px-4 py-3 tnum">
                      {formatDate(invoice.dueDate)}
                      {invoice.status === 'paid' && invoice.paidAt && <p className="text-xs text-muted">Thu {formatDate(invoice.paidAt)}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <InvoiceStatusBadge invoice={invoice} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {invoice.status === 'unpaid' && (
                          <>
                            <IconButton label={`Gửi email nhắc phòng ${invoice.room.code}`} size="sm" onClick={() => remind(invoice)} disabled={reminding === invoice._id}>
                              <BellRing className="size-4" />
                            </IconButton>
                            <Button size="sm" onClick={() => setPaying(invoice)} loading={busyId === invoice._id}>
                              Thu tiền
                            </Button>
                          </>
                        )}
                        <IconButton label={`Tải PDF hóa đơn ${invoice.code}`} size="sm" onClick={() => pdf(invoice)}>
                          <Download className="size-4" />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col gap-2 md:hidden">
            {items.map((invoice) => (
              <li key={invoice._id} className="rounded-card border border-line bg-surface p-4">
                <div className="flex items-start gap-3">
                  <RoomPlate code={invoice.room.code} size="sm" />
                  <Link to={`/quan-ly/hoa-don/${invoice._id}`} className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{invoice.tenant.name}</p>
                    <p className="text-xs text-muted">
                      Tháng {formatPeriod(invoice.period)}, hạn {formatDate(invoice.dueDate)}
                    </p>
                  </Link>
                  <InvoiceStatusBadge invoice={invoice} />
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <p className="text-lg font-bold tnum">{formatVND(invoice.total)}</p>
                  {invoice.status === 'unpaid' && (
                    <Button size="sm" onClick={() => setPaying(invoice)}>
                      Thu tiền
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <Pagination pagination={pagination} onChange={(page) => dispatch(setFilter({ page }))} label="hóa đơn" />
        </>
      )}

      <PayDialog invoice={paying} loading={Boolean(paying && busyId === paying._id)} onClose={() => setPaying(null)} onConfirm={confirmPay} />
    </div>
  )
}

export default InvoicesPage
