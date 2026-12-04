import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Plus, Trash2, Wrench } from 'lucide-react'
import { useFetch } from '../../hooks/useFetch'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { ApiError, api, assetUrl } from '../../lib/api'
import type { MaintenanceRequest, Paged, RequestCategory, RequestStatus } from '../../lib/types'
import { REQUEST_CATEGORY, REQUEST_FLOW, REQUEST_STATUS } from '../../lib/constants'
import { timeAgo } from '../../lib/format'
import { PageHeader } from '../../components/ui/PageHeader'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Field, Input, Textarea } from '../../components/ui/Field'
import { ImageUploader } from '../../components/ui/ImageUploader'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { EmptyState, ErrorState } from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/ui/Skeleton'
import { RequestTimeline } from '../../components/shared/RequestTimeline'
import { CATEGORY_ICON } from '../../components/shared/categoryIcon'
import { cn } from '../../components/ui/cn'

const Progress = ({ status }: { status: RequestStatus }) => {
  const index = REQUEST_FLOW.indexOf(status)
  return (
    <ol className="flex items-center gap-1.5" aria-label={`Tiến độ: ${REQUEST_STATUS[status].label}`}>
      {REQUEST_FLOW.map((s, i) => (
        <li key={s} className="flex items-center gap-1.5">
          <span className={cn('h-1.5 w-8 rounded-full sm:w-12', i <= index ? (status === 'done' ? 'bg-ok' : 'bg-plate') : 'bg-line-strong')} />
          <span className={cn('text-xs font-semibold', i === index ? 'text-ink' : 'text-muted', i !== index && 'hidden sm:inline')}>{REQUEST_STATUS[s].label}</span>
        </li>
      ))}
    </ol>
  )
}

const emptyForm = { title: '', description: '', category: 'other' as RequestCategory, images: [] as string[] }

const MyRequestsPage = () => {
  useDocumentTitle('Sửa chữa')
  const [params, setParams] = useSearchParams()
  const creating = params.get('moi') === '1'
  const { data, loading, error, refetch } = useFetch<Paged<MaintenanceRequest> & { counts: Record<RequestStatus, number> }>('/requests', { limit: 50 })
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [withdrawing, setWithdrawing] = useState<MaintenanceRequest | null>(null)

  const setCreating = (open: boolean) => setParams(open ? { moi: '1' } : {}, { replace: true })

  const validate = () => {
    const e: Record<string, string> = {}
    if (form.title.trim().length < 5) e.title = 'Tiêu đề tối thiểu 5 ký tự, ví dụ "Vòi sen bị rỉ nước"'
    if (form.description.trim().length < 10) e.description = 'Mô tả rõ hơn để chủ trọ gọi đúng thợ (tối thiểu 10 ký tự)'
    return e
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length) return
    setSaving(true)
    try {
      await api.post('/requests', { ...form, title: form.title.trim(), description: form.description.trim() })
      toast.success('Đã gửi yêu cầu', { description: 'Chủ trọ nhận được ngay, bạn theo dõi tiến độ ở trang này.' })
      setForm(emptyForm)
      setCreating(false)
      refetch()
    } catch (err) {
      const apiError = err as ApiError
      setErrors((apiError.errors as Record<string, string>) ?? {})
      toast.error(apiError.message)
    } finally {
      setSaving(false)
    }
  }

  const withdraw = async () => {
    if (!withdrawing) return
    setSaving(true)
    try {
      await api.delete(`/requests/${withdrawing._id}`)
      toast.success('Đã rút yêu cầu')
      setWithdrawing(null)
      refetch()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Sửa chữa"
        description="Báo hỏng hóc trong phòng kèm ảnh chụp. Yêu cầu đi qua ba bước Mới, Đang xử lý, Xong."
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
            Báo hỏng hóc
          </Button>
        }
      />

      {error ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : loading && !data ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : !data?.items.length ? (
        <EmptyState
          icon={<Wrench />}
          title="Chưa có yêu cầu nào"
          description="Vòi nước rỉ, bóng đèn cháy hay wifi chập chờn? Gửi yêu cầu để chủ trọ sắp xếp người sửa."
          action={<Button onClick={() => setCreating(true)}>Báo hỏng hóc</Button>}
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {data.items.map((request) => {
            const Icon = CATEGORY_ICON[request.category]
            return (
              <li key={request._id} className="rounded-card border border-line bg-surface p-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md bg-sunken px-1.5 py-0.5 text-xs font-medium text-ink-2">
                        <Icon className="size-3.5" /> {REQUEST_CATEGORY[request.category]}
                      </span>
                      <span className="text-xs text-muted">Gửi {timeAgo(request.createdAt)}</span>
                    </div>
                    <h2 className="mt-2 text-lg font-bold">{request.title}</h2>
                    <p className="mt-1 whitespace-pre-line text-[15px] text-ink-2">{request.description}</p>
                    {request.images.length > 0 && (
                      <div className="mt-3 flex gap-2">
                        {request.images.map((src) => (
                          <a key={src} href={assetUrl(src)} target="_blank" rel="noreferrer" className="overflow-hidden rounded-lg border border-line">
                            <img src={assetUrl(src)} alt={`Ảnh đính kèm: ${request.title}`} className="size-16 object-cover" />
                          </a>
                        ))}
                      </div>
                    )}
                    <div className="mt-4">
                      <Progress status={request.status} />
                    </div>
                  </div>
                  <div className="flex flex-col gap-3 md:w-72 md:border-l md:border-line md:pl-5">
                    <RequestTimeline history={request.history} />
                    {request.status === 'new' && (
                      <Button variant="ghost" size="sm" className="self-start text-debt hover:bg-debt-soft hover:text-debt" icon={<Trash2 className="size-4" />} onClick={() => setWithdrawing(request)}>
                        Rút yêu cầu
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="Báo hỏng hóc"
        description="Chủ trọ nhận được ngay và cập nhật tiến độ cho bạn."
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)} disabled={saving}>
              Hủy
            </Button>
            <Button type="submit" form="request-form" loading={saving} disabled={uploading}>
              Gửi yêu cầu
            </Button>
          </>
        }
      >
        <form id="request-form" onSubmit={submit} noValidate className="flex flex-col gap-4">
          <fieldset>
            <legend className="mb-2 text-[13px] font-semibold text-ink-2">Loại hỏng hóc</legend>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(REQUEST_CATEGORY) as RequestCategory[]).map((c) => {
                const Icon = CATEGORY_ICON[c]
                const active = form.category === c
                return (
                  <label
                    key={c}
                    className={cn(
                      'flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus',
                      active ? 'border-plate bg-plate text-plate-ink' : 'border-line hover:border-line-strong',
                    )}
                  >
                    <input type="radio" name="category" className="sr-only" checked={active} onChange={() => setForm({ ...form, category: c })} />
                    <Icon className="size-4" />
                    {REQUEST_CATEGORY[c]}
                  </label>
                )
              })}
            </div>
          </fieldset>
          <Field label="Tiêu đề" error={errors.title} required>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              onBlur={() => setErrors((prev) => ({ ...prev, title: validate().title ?? '' }))}
              placeholder="Vòi sen bị rỉ nước"
            />
          </Field>
          <Field label="Mô tả" error={errors.description} required>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              onBlur={() => setErrors((prev) => ({ ...prev, description: validate().description ?? '' }))}
              placeholder="Hỏng từ khi nào, ở vị trí nào, bạn có ở nhà giờ nào để thợ đến…"
            />
          </Field>
          <div>
            <p className="mb-2 text-[13px] font-semibold text-ink-2">Ảnh chụp</p>
            <ImageUploader value={form.images} onChange={(images) => setForm({ ...form, images })} max={4} onBusyChange={setUploading} label="Ảnh hỏng hóc" />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(withdrawing)}
        title="Rút yêu cầu này?"
        message="Chỉ rút được khi chủ trọ chưa nhận xử lý."
        confirmLabel="Rút yêu cầu"
        danger
        loading={saving}
        onClose={() => setWithdrawing(null)}
        onConfirm={withdraw}
      />
    </div>
  )
}

export default MyRequestsPage
