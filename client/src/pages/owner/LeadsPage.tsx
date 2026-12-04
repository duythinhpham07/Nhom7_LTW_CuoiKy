import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { CalendarDays, Phone, PhoneIncoming, Trash2 } from 'lucide-react'
import { useFetch } from '../../hooks/useFetch'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { api } from '../../lib/api'
import type { Lead, LeadStatus, Paged } from '../../lib/types'
import { LEAD_STATUS } from '../../lib/constants'
import { formatDate, formatMillion, timeAgo } from '../../lib/format'
import { PageHeader } from '../../components/ui/PageHeader'
import { RoomPlate } from '../../components/ui/RoomPlate'
import { Badge } from '../../components/ui/Badge'
import { IconButton } from '../../components/ui/Button'
import { Segmented } from '../../components/ui/Segmented'
import { Select } from '../../components/ui/Field'
import { Pagination } from '../../components/ui/Pagination'
import { EmptyState, ErrorState } from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/ui/Skeleton'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { cn } from '../../components/ui/cn'

const LeadsPage = () => {
  useDocumentTitle('Khách liên hệ')
  const [status, setStatus] = useState<LeadStatus | ''>('new')
  const [page, setPage] = useState(1)
  const { data, loading, error, refetch, setData } = useFetch<Paged<Lead>>('/leads', { status, page, limit: 12 })
  const [removing, setRemoving] = useState<Lead | null>(null)
  const [busy, setBusy] = useState(false)

  const changeStatus = async (lead: Lead, next: LeadStatus) => {
    try {
      await api.patch(`/leads/${lead._id}`, { status: next })
      setData((prev) =>
        prev
          ? {
              ...prev,
              items: status && next !== status ? prev.items.filter((l) => l._id !== lead._id) : prev.items.map((l) => (l._id === lead._id ? { ...l, status: next } : l)),
            }
          : prev,
      )
      toast.success(`${lead.name}: ${LEAD_STATUS[next].label}`)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const remove = async () => {
    if (!removing) return
    setBusy(true)
    try {
      await api.delete(`/leads/${removing._id}`)
      toast.success('Đã xóa liên hệ')
      setRemoving(null)
      refetch()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader title="Khách liên hệ" description="Người xem phòng trống để lại số điện thoại. Gọi lại sớm để giữ khách." />
      <Segmented
        className="mb-4"
        label="Lọc liên hệ"
        value={status}
        onChange={(v) => {
          setStatus(v)
          setPage(1)
        }}
        options={[
          { value: 'new' as const, label: 'Chưa gọi' },
          { value: 'contacted' as const, label: 'Đã liên hệ' },
          { value: 'closed' as const, label: 'Đã xong' },
          { value: '' as const, label: 'Tất cả' },
        ]}
      />

      {error ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : loading && !data ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : !data?.items.length ? (
        <EmptyState icon={<PhoneIncoming />} title="Không có liên hệ nào" description="Khi khách để lại số điện thoại ở trang phòng trống, liên hệ sẽ hiện ở đây." />
      ) : (
        <ul className={cn('grid gap-3 md:grid-cols-2', loading && 'opacity-60')}>
          {data.items.map((lead) => (
            <li key={lead._id} className="flex flex-col rounded-card border border-line bg-surface p-4">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-semibold">{lead.name}</p>
                    <Badge tone={LEAD_STATUS[lead.status].tone}>{LEAD_STATUS[lead.status].label}</Badge>
                  </div>
                  <a href={`tel:${lead.phone}`} className="mt-1 inline-flex items-center gap-1.5 text-[15px] font-semibold text-plate hover:underline tnum">
                    <Phone className="size-4" />
                    {lead.phone}
                  </a>
                </div>
                <span className="text-xs text-muted">{timeAgo(lead.createdAt)}</span>
              </div>
              {lead.message && <p className="mt-3 rounded-xl bg-sunken px-3 py-2 text-sm text-ink-2">{lead.message}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                <Link to={`/quan-ly/phong/${lead.room._id}`} className="flex items-center gap-2 hover:text-plate">
                  <RoomPlate code={lead.room.code} size="xs" />
                  <span className="text-muted">
                    {lead.property.name}, {formatMillion(lead.room.price)}
                  </span>
                </Link>
                {lead.room.status !== 'vacant' && <Badge tone="neutral">Phòng đã có người</Badge>}
                {lead.visitDate && (
                  <span className="inline-flex items-center gap-1 text-muted">
                    <CalendarDays className="size-4" /> Muốn xem {formatDate(lead.visitDate)}
                  </span>
                )}
              </div>
              <div className="mt-4 flex items-center gap-2 border-t border-line pt-3">
                <label htmlFor={`lead-${lead._id}`} className="sr-only">
                  Trạng thái liên hệ của {lead.name}
                </label>
                <Select
                  id={`lead-${lead._id}`}
                  value={lead.status}
                  onChange={(e) => changeStatus(lead, e.target.value as LeadStatus)}
                  className="h-9 w-40 text-sm font-medium"
                >
                  {(Object.keys(LEAD_STATUS) as LeadStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {LEAD_STATUS[s].label}
                    </option>
                  ))}
                </Select>
                <IconButton label={`Xóa liên hệ của ${lead.name}`} size="sm" className="ml-auto" onClick={() => setRemoving(lead)}>
                  <Trash2 className="size-4" />
                </IconButton>
              </div>
            </li>
          ))}
        </ul>
      )}
      {data && <Pagination pagination={data.pagination} onChange={setPage} label="liên hệ" />}

      <ConfirmDialog
        open={Boolean(removing)}
        danger
        title="Xóa liên hệ này?"
        message={removing ? `Thông tin của ${removing.name} (${removing.phone}) sẽ bị xóa.` : ''}
        confirmLabel="Xóa"
        loading={busy}
        onClose={() => setRemoving(null)}
        onConfirm={remove}
      />
    </div>
  )
}

export default LeadsPage
