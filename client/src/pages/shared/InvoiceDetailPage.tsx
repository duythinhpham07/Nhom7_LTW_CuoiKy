import { Fragment, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ArrowLeft, BellRing, Copy, Download, Droplets, Trash2, Undo2, Zap } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useFetch } from '../../hooks/useFetch'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { api, downloadPdf } from '../../lib/api'
import type { Invoice } from '../../lib/types'
import { formatDate, formatDateTime, formatNumber, formatPeriod, formatVND } from '../../lib/format'
import { RoomPlate } from '../../components/ui/RoomPlate'
import { Odometer } from '../../components/ui/Odometer'
import { Button } from '../../components/ui/Button'
import { PageSpinner } from '../../components/ui/Spinner'
import { ErrorState } from '../../components/ui/EmptyState'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { PayDialog } from '../../components/owner/PayDialog'
import { InvoiceStatusBadge, isOverdue } from '../../components/owner/InvoiceStatusBadge'
import { cn } from '../../components/ui/cn'

const LINE_COLOR: Record<string, string> = {
  rent: 'var(--series-1)',
  electric: 'var(--series-2)',
  water: 'var(--series-3)',
  service: 'var(--series-4)',
}

const InvoiceDetailPage = () => {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const isOwner = user?.role === 'owner'
  const base = isOwner ? '/quan-ly/hoa-don' : '/toi/hoa-don'
  const { data, error, loading, setData, refetch } = useFetch<{ invoice: Invoice }>(id ? `/invoices/${id}` : null)
  const invoice = data?.invoice
  useDocumentTitle(invoice ? `Hóa đơn ${invoice.room.code} tháng ${formatPeriod(invoice.period)}` : 'Hóa đơn')
  const [paying, setPaying] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (loading && !invoice) return <PageSpinner label="Đang mở hóa đơn" />
  if (error || !invoice) {
    return (
      <div className="mx-auto max-w-lg py-10">
        <ErrorState message={error?.message ?? 'Không tìm thấy hóa đơn'} />
        <div className="mt-4 text-center">
          <Link to={base} className="text-sm font-semibold text-plate hover:underline">
            Về danh sách hóa đơn
          </Link>
        </div>
      </div>
    )
  }

  const run = async (key: string, task: () => Promise<void>) => {
    setBusy(key)
    try {
      await task()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(null)
    }
  }

  const pay = (method: 'cash' | 'transfer') =>
    run('pay', async () => {
      const result = await api.patch<{ invoice: Invoice }>(`/invoices/${invoice._id}/pay`, { paymentMethod: method })
      setData({ invoice: { ...invoice, ...result.invoice, room: invoice.room, tenant: invoice.tenant, property: invoice.property, owner: invoice.owner, contract: invoice.contract } })
      setPaying(false)
      toast.success('Đã ghi nhận thanh toán')
    })

  const unpay = () =>
    run('unpay', async () => {
      await api.patch(`/invoices/${invoice._id}/unpay`)
      refetch()
      toast.info('Đã chuyển về chưa thu')
    })

  const remind = () =>
    run('remind', async () => {
      const result = await api.post<{ message: string; previewUrl?: string }>(`/invoices/${invoice._id}/reminders`)
      toast.success(result.message, {
        action: result.previewUrl ? { label: 'Xem email', onClick: () => window.open(result.previewUrl, '_blank', 'noopener') } : undefined,
      })
      refetch()
    })

  const remove = () =>
    run('delete', async () => {
      const result = await api.delete<{ message: string }>(`/invoices/${invoice._id}`)
      toast.success(result.message)
      navigate(base, { replace: true })
    })

  const copyCode = async () => {
    await navigator.clipboard.writeText(invoice.code)
    toast.success('Đã chép nội dung chuyển khoản')
  }

  const overdue = isOverdue(invoice)
  const owner = typeof invoice.owner === 'object' ? invoice.owner : undefined

  return (
    <div className="mx-auto max-w-4xl">
      <Link to={base} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-4" />
        Danh sách hóa đơn
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        <Button variant="secondary" icon={<Download className="size-4" />} onClick={() => run('pdf', () => downloadPdf(invoice._id, invoice.code))} loading={busy === 'pdf'}>
          Tải PDF
        </Button>
        {isOwner && invoice.status === 'unpaid' && (
          <>
            <Button variant="secondary" icon={<BellRing className="size-4" />} onClick={remind} loading={busy === 'remind'}>
              Gửi email nhắc
            </Button>
            <Button onClick={() => setPaying(true)}>Đánh dấu đã thu</Button>
          </>
        )}
        {isOwner && invoice.status === 'paid' && (
          <Button variant="ghost" icon={<Undo2 className="size-4" />} onClick={unpay} loading={busy === 'unpay'}>
            Chuyển về chưa thu
          </Button>
        )}
      </div>

      <article className="relative mt-4 overflow-hidden rounded-sheet border border-line bg-surface shadow-[0_30px_60px_-40px_rgb(20_33_61/0.5)]">
        <div className={cn('h-1.5', invoice.status === 'paid' ? 'bg-ok' : overdue ? 'bg-debt' : 'bg-wait')} aria-hidden="true" />
        <header className="flex flex-col gap-5 border-b border-dashed border-line-strong p-6 sm:flex-row sm:items-start sm:justify-between sm:p-8">
          <div className="flex items-start gap-4">
            <RoomPlate code={invoice.room.code} size="lg" />
            <div>
              <p className="text-sm font-semibold text-muted">{invoice.property.name}</p>
              <h1 className="mt-0.5 text-[26px] font-bold sm:text-[30px]">Hóa đơn tháng {formatPeriod(invoice.period)}</h1>
              <p className="mt-1 text-sm text-muted">
                Mã <span className="font-semibold text-ink-2">{invoice.code}</span>
              </p>
            </div>
          </div>
          <div className="flex flex-col items-start gap-1 sm:items-end">
            <InvoiceStatusBadge invoice={invoice} payer={!isOwner} />
            <p className="mt-1 text-sm text-muted">
              {invoice.status === 'paid'
                ? `Đã thu ${formatDate(invoice.paidAt)} (${invoice.paymentMethod === 'cash' ? 'tiền mặt' : 'chuyển khoản'})`
                : `Hạn đóng ${formatDate(invoice.dueDate)}`}
            </p>
            {invoice.remindedAt && invoice.status === 'unpaid' && (
              <p className="text-xs text-muted">Đã nhắc {invoice.reminderCount || 1} lần, gần nhất {formatDateTime(invoice.remindedAt)}</p>
            )}
          </div>
        </header>

        <div className="grid gap-px bg-line sm:grid-cols-2">
          {[
            { icon: Zap, label: 'Điện', unit: 'kWh', m: invoice.electric, tone: 'text-volt', digits: 5 },
            { icon: Droplets, label: 'Nước', unit: 'm³', m: invoice.water, tone: 'text-water', digits: 4 },
          ].map(({ icon: Icon, label, unit, m, tone, digits }) => (
            <div key={label} className="bg-surface p-6 sm:px-8">
              <p className={cn('flex items-center gap-1.5 text-sm font-bold', tone)}>
                <Icon className="size-4" /> {label}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
                <div>
                  <p className="mb-1 text-xs text-muted">Số cũ</p>
                  <Odometer value={m.old} digits={digits} size="sm" />
                </div>
                <div>
                  <p className="mb-1 text-xs text-muted">Số mới</p>
                  <Odometer value={m.new} digits={digits} size="sm" />
                </div>
                <div className="ml-auto text-right">
                  <p className="text-xs text-muted">Tiêu thụ</p>
                  <p className="text-xl font-bold tnum">
                    {formatNumber(m.used)} <span className="text-sm font-medium text-muted">{unit}</span>
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="p-6 sm:p-8">
          <table className="w-full text-[15px]">
            <caption className="sr-only">Các khoản thu</caption>
            <thead>
              <tr className="border-b border-line text-left text-xs text-muted">
                <th scope="col" className="pb-2 font-semibold">Khoản</th>
                <th scope="col" className="hidden pb-2 text-right font-semibold sm:table-cell">Số lượng</th>
                <th scope="col" className="hidden pb-2 text-right font-semibold sm:table-cell">Đơn giá</th>
                <th scope="col" className="pb-2 text-right font-semibold">Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              {invoice.lines?.map((line) => (
                <Fragment key={line.kind}>
                  <tr className="border-b border-line">
                    <th scope="row" className="py-3 text-left font-semibold">
                      <span className="flex items-center gap-2.5">
                        <span className="h-4 w-1 rounded-full" style={{ background: LINE_COLOR[line.kind] }} aria-hidden="true" />
                        {line.label}
                      </span>
                      <span className="mt-0.5 block pl-3.5 text-xs font-normal text-muted sm:hidden">
                        {formatNumber(line.quantity)} {line.unit} × {formatNumber(line.unitPrice)} đ
                      </span>
                    </th>
                    <td className="hidden py-3 text-right tnum sm:table-cell">
                      {formatNumber(line.quantity)} {line.unit}
                    </td>
                    <td className="hidden py-3 text-right tnum sm:table-cell">{formatNumber(line.unitPrice)}</td>
                    <td className="py-3 text-right font-bold tnum">{formatNumber(line.amount)}</td>
                  </tr>
                  {line.tiers?.map((tier) => (
                    <tr key={`${line.kind}-${tier.label}`} className="text-[13px] text-muted">
                      <td className="py-1 pl-6">{tier.label}</td>
                      <td className="hidden py-1 text-right tnum sm:table-cell">{formatNumber(tier.kwh)} kWh</td>
                      <td className="hidden py-1 text-right tnum sm:table-cell">{formatNumber(tier.unitPrice)}</td>
                      <td className="py-1 text-right tnum">{formatNumber(tier.amount)}</td>
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>

          <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="text-sm">
              <p className="text-muted">Người thuê</p>
              <p className="font-semibold">
                {invoice.tenant.name}, {invoice.tenant.phone}
              </p>
              {owner && (
                <>
                  <p className="mt-2 text-muted">Chủ trọ</p>
                  <p className="font-semibold">
                    {owner.name}, {owner.phone}
                  </p>
                </>
              )}
            </div>
            <div className="rounded-2xl bg-ink px-6 py-5 text-paper sm:min-w-72">
              <p className="text-sm opacity-75">Tổng cộng</p>
              <p className="display-tight text-[36px] font-bold leading-tight tnum">{formatVND(invoice.total)}</p>
            </div>
          </div>

          {invoice.property.bankInfo && invoice.status === 'unpaid' && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-line-strong p-4 text-sm">
              <div>
                <p className="text-muted">Chuyển khoản tới</p>
                <p className="font-semibold">{invoice.property.bankInfo}</p>
                <p className="text-muted">
                  Nội dung: <span className="font-semibold text-ink">{invoice.code}</span>
                </p>
              </div>
              <Button variant="secondary" size="sm" icon={<Copy className="size-4" />} onClick={copyCode}>
                Chép nội dung
              </Button>
            </div>
          )}
        </div>
      </article>

      {isOwner && invoice.status === 'unpaid' && (
        <div className="mt-6 flex flex-col items-start gap-2 rounded-card border border-line p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">Chỉ số bị nhập sai?</p>
            <p className="text-sm text-muted">Hủy hóa đơn này, sửa chỉ số ở trang Điện nước rồi phát hành lại.</p>
          </div>
          <Button variant="ghost" className="text-debt hover:bg-debt-soft hover:text-debt" icon={<Trash2 className="size-4" />} onClick={() => setConfirmDelete(true)}>
            Hủy hóa đơn
          </Button>
        </div>
      )}

      <PayDialog invoice={paying ? invoice : null} loading={busy === 'pay'} onClose={() => setPaying(false)} onConfirm={pay} />
      <ConfirmDialog
        open={confirmDelete}
        danger
        title="Hủy hóa đơn này?"
        message={`Hóa đơn ${invoice.code} sẽ bị xóa. Chỉ số điện nước tháng ${formatPeriod(invoice.period)} của phòng ${invoice.room.code} được mở khóa để sửa.`}
        confirmLabel="Hủy hóa đơn"
        loading={busy === 'delete'}
        onClose={() => setConfirmDelete(false)}
        onConfirm={remove}
      />
    </div>
  )
}

export default InvoiceDetailPage
