import { useState } from 'react'
import { toast } from 'sonner'
import { Camera } from 'lucide-react'
import { useFetch } from '../../hooks/useFetch'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { api, assetUrl } from '../../lib/api'
import type { MaintenanceRequest, Paged, RequestStatus } from '../../lib/types'
import { REQUEST_CATEGORY, REQUEST_FLOW, REQUEST_STATUS } from '../../lib/constants'
import { timeAgo } from '../../lib/format'
import { PageHeader } from '../../components/ui/PageHeader'
import { RoomPlate } from '../../components/ui/RoomPlate'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Field, Textarea } from '../../components/ui/Field'
import { ErrorState } from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/ui/Skeleton'
import { RequestTimeline } from '../../components/shared/RequestTimeline'
import { CATEGORY_ICON } from '../../components/shared/categoryIcon'
import { cn } from '../../components/ui/cn'

const columnTone: Record<RequestStatus, string> = {
  new: 'bg-debt',
  in_progress: 'bg-wait',
  done: 'bg-ok',
}

const NEXT_LABEL: Partial<Record<RequestStatus, string>> = {
  new: 'Nhận xử lý',
  in_progress: 'Báo đã sửa xong',
}

const RequestsPage = () => {
  useDocumentTitle('Sửa chữa')
  const { data, loading, error, refetch, setData } = useFetch<Paged<MaintenanceRequest> & { counts: Record<RequestStatus, number> }>('/requests', { limit: 100 })
  const [open, setOpen] = useState<MaintenanceRequest | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const advance = async (request: MaintenanceRequest) => {
    const next = REQUEST_FLOW[REQUEST_FLOW.indexOf(request.status) + 1]
    if (!next) return
    setBusy(true)
    try {
      const { request: updated } = await api.patch<{ request: MaintenanceRequest }>(`/requests/${request._id}/status`, { status: next, note: note.trim() })
      const merged = { ...request, status: updated.status, history: updated.history, updatedAt: updated.updatedAt }
      setData((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((r) => (r._id === request._id ? merged : r)),
              counts: { ...prev.counts, [request.status]: prev.counts[request.status] - 1, [next]: prev.counts[next] + 1 },
            }
          : prev,
      )
      setOpen(null)
      setNote('')
      toast.success(`Phòng ${request.room.code}: ${REQUEST_STATUS[next].label}`, { description: 'Người thuê thấy cập nhật này ngay trên trang của họ.' })
    } catch (err) {
      toast.error((err as Error).message)
      refetch()
    } finally {
      setBusy(false)
    }
  }

  const items = data?.items ?? []

  return (
    <div>
      <PageHeader title="Sửa chữa" description="Yêu cầu do người thuê gửi, đi theo đúng thứ tự Mới, Đang xử lý, Xong." />

      {error ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {REQUEST_FLOW.map((status) => {
            const list = items.filter((r) => r.status === status)
            return (
              <section key={status} aria-labelledby={`col-${status}`} className="flex min-h-40 flex-col rounded-sheet bg-sunken/70 p-3">
                <h2 id={`col-${status}`} className="flex items-center gap-2 px-1.5 pb-3 pt-1 text-sm font-bold">
                  <span className={cn('size-2.5 rounded-full', columnTone[status])} aria-hidden="true" />
                  {REQUEST_STATUS[status].label}
                  <span className="ml-auto rounded-full bg-surface px-2 py-0.5 text-xs text-muted tnum">{data?.counts[status] ?? 0}</span>
                </h2>
                <ul className="flex flex-col gap-2">
                  {loading && !data
                    ? Array.from({ length: 2 }, (_, i) => <Skeleton key={i} className="h-28" />)
                    : list.map((request) => {
                        const Icon = CATEGORY_ICON[request.category]
                        return (
                          <li key={request._id}>
                            <button
                              type="button"
                              onClick={() => {
                                setOpen(request)
                                setNote('')
                              }}
                              className="w-full rounded-card border border-line bg-surface p-3.5 text-left transition-[border-color,box-shadow] hover:border-line-strong hover:shadow-[0_8px_20px_-12px_rgb(20_33_61/0.35)]"
                            >
                              <div className="flex items-start gap-3">
                                <RoomPlate code={request.room.code} size="sm" muted={status === 'done'} />
                                <div className="min-w-0 flex-1">
                                  <p className={cn('line-clamp-2 text-sm font-semibold', status === 'done' && 'text-muted')}>{request.title}</p>
                                  <p className="mt-1 truncate text-xs text-muted">
                                    {request.tenant.name}, {timeAgo(request.status === 'new' ? request.createdAt : request.updatedAt)}
                                  </p>
                                </div>
                              </div>
                              <div className="mt-3 flex items-center gap-2 text-xs text-muted">
                                <span className="inline-flex items-center gap-1 rounded-md bg-sunken px-1.5 py-0.5 font-medium text-ink-2">
                                  <Icon className="size-3.5" />
                                  {REQUEST_CATEGORY[request.category]}
                                </span>
                                {request.images.length > 0 && (
                                  <span className="inline-flex items-center gap-1">
                                    <Camera className="size-3.5" /> {request.images.length}
                                  </span>
                                )}
                                <span className="ml-auto truncate">{request.property.name}</span>
                              </div>
                            </button>
                          </li>
                        )
                      })}
                  {data && list.length === 0 && <li className="rounded-card border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">Trống</li>}
                </ul>
              </section>
            )
          })}
        </div>
      )}

      <Modal
        open={Boolean(open)}
        onClose={() => setOpen(null)}
        side
        title={open?.title ?? ''}
        description={open ? `Phòng ${open.room.code}, ${open.property.name}` : undefined}
        footer={
          open && NEXT_LABEL[open.status] ? (
            <>
              <Button variant="secondary" onClick={() => setOpen(null)} disabled={busy}>
                Đóng
              </Button>
              <Button onClick={() => advance(open)} loading={busy}>
                {NEXT_LABEL[open.status]}
              </Button>
            </>
          ) : undefined
        }
      >
        {open && (
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={REQUEST_STATUS[open.status].tone}>{REQUEST_STATUS[open.status].label}</Badge>
              <span className="text-sm text-muted">
                {open.tenant.name},{' '}
                <a href={`tel:${open.tenant.phone}`} className="font-semibold text-plate hover:underline">
                  {open.tenant.phone}
                </a>
              </span>
            </div>
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink-2">{open.description}</p>
            {open.images.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {open.images.map((src) => (
                  <a key={src} href={assetUrl(src)} target="_blank" rel="noreferrer" className="overflow-hidden rounded-xl border border-line">
                    <img src={assetUrl(src)} alt={`Ảnh đính kèm: ${open.title}`} className="aspect-square w-full object-cover transition-transform hover:scale-105" />
                  </a>
                ))}
              </div>
            )}
            <div>
              <p className="mb-3 text-sm font-bold">Diễn biến</p>
              <RequestTimeline history={open.history} />
            </div>
            {NEXT_LABEL[open.status] && (
              <Field label="Ghi chú cho người thuê" hint="Ví dụ: thợ đến lúc 9h sáng mai">
                <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
              </Field>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

export default RequestsPage
