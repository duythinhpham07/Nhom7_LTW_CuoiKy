import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Download, ReceiptText } from 'lucide-react'
import { useFetch } from '../../hooks/useFetch'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { downloadPdf } from '../../lib/api'
import type { Invoice, InvoiceSummary, Paged } from '../../lib/types'
import { formatDate, formatNumber, formatPeriod, formatVND } from '../../lib/format'
import { PageHeader } from '../../components/ui/PageHeader'
import { IconButton } from '../../components/ui/Button'
import { Segmented } from '../../components/ui/Segmented'
import { Pagination } from '../../components/ui/Pagination'
import { EmptyState, ErrorState } from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/ui/Skeleton'
import { InvoiceStatusBadge, isOverdue } from '../../components/owner/InvoiceStatusBadge'
import { cn } from '../../components/ui/cn'

const MyInvoicesPage = () => {
  useDocumentTitle('Hóa đơn của tôi')
  const [status, setStatus] = useState<'' | 'unpaid' | 'paid'>('')
  const [page, setPage] = useState(1)
  const { data, loading, error, refetch } = useFetch<Paged<Invoice> & { summary: InvoiceSummary }>('/invoices', {
    status,
    page,
    limit: 12,
    sort: 'period',
    order: 'desc',
  })

  const pdf = async (invoice: Invoice) => {
    try {
      await downloadPdf(invoice._id, invoice.code)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  return (
    <div>
      <PageHeader title="Hóa đơn" description="Tiền phòng, điện, nước và dịch vụ hằng tháng. Bấm vào tháng để xem cách tính từng khoản." />

      {data?.summary && data.summary.unpaid > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-card border border-debt/30 bg-debt-soft/50 px-5 py-4">
          <p className="text-sm">Bạn còn phải đóng</p>
          <p className="text-2xl font-bold text-debt tnum">{formatVND(data.summary.unpaid)}</p>
        </div>
      )}

      <Segmented
        className="mb-4"
        label="Lọc hóa đơn"
        value={status}
        onChange={(v) => {
          setStatus(v)
          setPage(1)
        }}
        options={[
          { value: '' as const, label: 'Tất cả' },
          { value: 'unpaid' as const, label: 'Chưa đóng' },
          { value: 'paid' as const, label: 'Đã đóng' },
        ]}
      />

      {error ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : loading && !data ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : !data?.items.length ? (
        <EmptyState icon={<ReceiptText />} title="Chưa có hóa đơn" description="Hóa đơn được phát hành sau khi chủ trọ ghi chỉ số điện nước cuối tháng." />
      ) : (
        <ul className={cn('flex flex-col gap-2', loading && 'opacity-60')}>
          {data.items.map((invoice) => (
            <li key={invoice._id} className={cn('flex items-center gap-4 rounded-card border bg-surface p-4', isOverdue(invoice) ? 'border-debt/40' : 'border-line')}>
              <Link to={`/toi/hoa-don/${invoice._id}`} className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-6">
                <span className="whitespace-nowrap font-bold sm:w-32">Tháng {formatPeriod(invoice.period)}</span>
                <span className="text-sm text-muted tnum sm:w-32">
                  {formatNumber(invoice.electric.used)} kWh, {formatNumber(invoice.water.used)} m³
                </span>
                <span className="text-sm text-muted">
                  {invoice.status === 'paid' ? `Đã đóng ${formatDate(invoice.paidAt)}` : `Hạn ${formatDate(invoice.dueDate)}`}
                </span>
              </Link>
              <span className="text-right text-lg font-bold tnum">{formatVND(invoice.total)}</span>
              <span className="hidden w-24 sm:block">
                <InvoiceStatusBadge invoice={invoice} payer />
              </span>
              <IconButton label={`Tải PDF hóa đơn tháng ${formatPeriod(invoice.period)}`} size="sm" onClick={() => pdf(invoice)}>
                <Download className="size-4" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      {data && <Pagination pagination={data.pagination} onChange={setPage} label="hóa đơn" />}
    </div>
  )
}

export default MyInvoicesPage
