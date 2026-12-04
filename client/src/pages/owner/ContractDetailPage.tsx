import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import { ArrowLeft, CalendarX2, Pencil, TriangleAlert } from 'lucide-react'
import { useFetch } from '../../hooks/useFetch'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { ApiError, api } from '../../lib/api'
import type { Contract, Invoice, Paged } from '../../lib/types'
import { formatDate, formatNumber, formatPeriod, formatVND, relativeDays, toInputDate } from '../../lib/format'
import { RoomPlate } from '../../components/ui/RoomPlate'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { Avatar } from '../../components/ui/Avatar'
import { Modal } from '../../components/ui/Modal'
import { Field, Input, Textarea } from '../../components/ui/Field'
import { PageSpinner } from '../../components/ui/Spinner'
import { ErrorState } from '../../components/ui/EmptyState'
import { InvoiceStatusBadge } from '../../components/owner/InvoiceStatusBadge'

const ContractDetailPage = () => {
  const { id } = useParams()
  const { data, loading, error, refetch, setData } = useFetch<{ contract: Contract }>(id ? `/contracts/${id}` : null)
  const invoices = useFetch<Paged<Invoice>>('/invoices', { contract: id, limit: 24, sort: 'period', order: 'desc' })
  const contract = data?.contract
  useDocumentTitle(contract ? `Hợp đồng ${contract.code}` : 'Hợp đồng')
  const [ending, setEnding] = useState(false)
  const [unpaid, setUnpaid] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ endDate: '', deposit: '', occupants: '', note: '' })

  if (loading && !contract) return <PageSpinner />
  if (error || !contract) return <ErrorState message={error?.message ?? 'Không tìm thấy hợp đồng'} />

  const end = async (force = false) => {
    setBusy(true)
    try {
      await api.patch(`/contracts/${contract._id}/end`, { force })
      toast.success(`Đã kết thúc hợp đồng, phòng ${contract.room.code} trở lại trạng thái Trống`)
      setEnding(false)
      setUnpaid(null)
      refetch()
    } catch (err) {
      const apiError = err as ApiError
      if (apiError.status === 409 && typeof apiError.errors?.unpaid === 'number') setUnpaid(apiError.errors.unpaid)
      else toast.error(apiError.message)
    } finally {
      setBusy(false)
    }
  }

  const openEdit = () => {
    setForm({
      endDate: toInputDate(contract.endDate),
      deposit: String(contract.deposit),
      occupants: String(contract.occupants),
      note: contract.note ?? '',
    })
    setEditing(true)
  }

  const saveEdit = async () => {
    setBusy(true)
    try {
      const result = await api.put<{ contract: Contract }>(`/contracts/${contract._id}`, {
        endDate: form.endDate,
        deposit: Number(form.deposit.replace(/\D/g, '')),
        occupants: Number(form.occupants),
        note: form.note,
      })
      setData({ contract: { ...contract, ...result.contract, room: contract.room, tenant: contract.tenant, property: contract.property, owner: contract.owner } })
      setEditing(false)
      toast.success('Đã lưu hợp đồng')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const start = new Date(contract.startDate).getTime()
  const finish = new Date(contract.endDate).getTime()
  const progress = contract.status === 'ended' ? 1 : Math.min(1, Math.max(0, (Date.now() - start) / (finish - start)))
  const unpaidItems = invoices.data?.items.filter((i) => i.status === 'unpaid') ?? []

  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/quan-ly/hop-dong" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Hợp đồng
      </Link>

      <header className="mt-3 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <RoomPlate code={contract.room.code} size="lg" muted={contract.status === 'ended'} />
          <div>
            <p className="text-sm font-semibold text-muted">{contract.property.name}</p>
            <div className="mt-1 flex items-center gap-3">
              <h1 className="text-[28px] font-bold">{contract.code}</h1>
              {contract.status === 'active' ? <Badge tone="plate">Hiệu lực</Badge> : <Badge>Đã kết thúc</Badge>}
            </div>
          </div>
        </div>
        {contract.status === 'active' && (
          <div className="flex gap-2">
            <Button variant="secondary" icon={<Pencil className="size-4" />} onClick={openEdit}>
              Sửa
            </Button>
            <Button variant="danger" icon={<CalendarX2 className="size-4" />} onClick={() => setEnding(true)}>
              Kết thúc hợp đồng
            </Button>
          </div>
        )}
      </header>

      <Card className="mt-6 p-5 sm:p-6">
        <div className="flex justify-between text-sm">
          <span>
            <span className="block text-xs font-semibold text-muted">Bắt đầu</span>
            <span className="font-bold tnum">{formatDate(contract.startDate)}</span>
          </span>
          <span className="text-center text-xs font-semibold text-muted self-end">
            {contract.status === 'active' ? `Còn ${relativeDays(contract.endDate).replace('còn ', '')}` : `Kết thúc ngày ${formatDate(contract.endedAt)}`}
          </span>
          <span className="text-right">
            <span className="block text-xs font-semibold text-muted">Kết thúc</span>
            <span className="font-bold tnum">{formatDate(contract.endDate)}</span>
          </span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-label="Thời gian hợp đồng đã qua" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
          <span className={contract.status === 'active' ? 'block h-full rounded-full bg-plate' : 'block h-full rounded-full bg-muted/40'} style={{ width: `${progress * 100}%` }} />
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
          {[
            ['Giá thuê', formatVND(contract.rent)],
            ['Tiền cọc', formatVND(contract.deposit)],
            ['Số người ở', `${contract.occupants} người`],
            ['Điện lúc nhận', `${formatNumber(contract.startElectric)} kWh`],
            ['Nước lúc nhận', `${formatNumber(contract.startWater)} m³`],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs font-semibold text-muted">{label}</dt>
              <dd className="mt-0.5 font-bold tnum">{value}</dd>
            </div>
          ))}
        </dl>
        {contract.note && <p className="mt-5 rounded-xl bg-sunken px-4 py-3 text-sm text-ink-2">{contract.note}</p>}
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card>
          <CardHeader title="Người thuê" />
          <div className="p-5">
            <div className="flex items-center gap-3">
              <Avatar name={contract.tenant.name} size="lg" />
              <div>
                <p className="font-semibold">{contract.tenant.name}</p>
                <a href={`tel:${contract.tenant.phone}`} className="text-sm text-plate hover:underline">
                  {contract.tenant.phone}
                </a>
              </div>
            </div>
            <dl className="mt-4 flex flex-col gap-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Email</dt>
                <dd className="truncate font-medium">{contract.tenant.email}</dd>
              </div>
              {contract.tenant.idNumber && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">CCCD</dt>
                  <dd className="font-medium tnum">{contract.tenant.idNumber}</dd>
                </div>
              )}
              {contract.tenant.hometown && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Quê quán</dt>
                  <dd className="font-medium">{contract.tenant.hometown}</dd>
                </div>
              )}
            </dl>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Hóa đơn theo hợp đồng"
            description={unpaidItems.length ? `${unpaidItems.length} hóa đơn chưa thu, ${formatVND(unpaidItems.reduce((s, i) => s + i.total, 0))}` : invoices.data?.items.length ? 'Đã thu đủ' : undefined}
          />
          <ul className="mt-3 divide-y divide-line">
            {invoices.data?.items.map((invoice) => (
              <li key={invoice._id}>
                <Link to={`/quan-ly/hoa-don/${invoice._id}`} className="flex items-center justify-between gap-3 px-5 py-3 text-sm hover:bg-surface-2">
                  <span className="font-semibold tnum">Tháng {formatPeriod(invoice.period)}</span>
                  <span className="ml-auto font-bold tnum">{formatVND(invoice.total)}</span>
                  <span className="w-24 text-right">
                    <InvoiceStatusBadge invoice={invoice} />
                  </span>
                </Link>
              </li>
            ))}
            {invoices.data && !invoices.data.items.length && <li className="px-5 py-4 text-sm text-muted">Chưa có hóa đơn nào.</li>}
          </ul>
        </Card>
      </div>

      <Modal
        open={ending}
        onClose={() => {
          setEnding(false)
          setUnpaid(null)
        }}
        size="sm"
        title={`Kết thúc hợp đồng ${contract.code}?`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEnding(false)} disabled={busy}>
              Hủy
            </Button>
            {unpaid ? (
              <Button variant="danger" onClick={() => end(true)} loading={busy}>
                Vẫn kết thúc
              </Button>
            ) : (
              <Button variant="danger" onClick={() => end(false)} loading={busy}>
                Kết thúc hợp đồng
              </Button>
            )}
          </>
        }
      >
        {unpaid ? (
          <div className="flex gap-3 rounded-xl bg-debt-soft p-4 text-sm text-ink">
            <TriangleAlert className="size-5 shrink-0 text-debt" />
            <p>
              {contract.tenant.name} còn <b>{unpaid} hóa đơn chưa thanh toán</b>. Các hóa đơn này vẫn được giữ lại để theo dõi công nợ sau khi kết thúc.
            </p>
          </div>
        ) : (
          <p className="text-[15px] text-ink-2">
            Phòng {contract.room.code} sẽ chuyển về <b>Trống</b> và hiện trên trang tìm phòng. Người thuê vẫn xem được hóa đơn cũ.
          </p>
        )}
      </Modal>

      <Modal
        open={editing}
        onClose={() => setEditing(false)}
        title="Sửa hợp đồng"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(false)} disabled={busy}>
              Hủy
            </Button>
            <Button onClick={saveEdit} loading={busy}>
              Lưu thay đổi
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Gia hạn đến">
            <Input type="date" min={toInputDate(contract.startDate)} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
          </Field>
          <Field label="Số người ở">
            <Input type="number" min={1} max={10} value={form.occupants} onChange={(e) => setForm({ ...form, occupants: e.target.value })} />
          </Field>
          <Field label="Tiền cọc" className="sm:col-span-2">
            <Input inputMode="numeric" value={form.deposit} onChange={(e) => setForm({ ...form, deposit: e.target.value })} suffix="đ" />
          </Field>
          <Field label="Ghi chú" className="sm:col-span-2">
            <Textarea value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </Field>
        </div>
      </Modal>
    </div>
  )
}

export default ContractDetailPage
