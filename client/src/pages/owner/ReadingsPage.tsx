import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ChevronLeft, ChevronRight, FileCheck2, RotateCcw, Save, Zap, Droplets } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '../../store'
import {
  fetchSheet,
  generateFromSheet,
  resetDrafts,
  restoreDrafts,
  saveSheet,
  selectDirtyRoomIds,
  selectSheetSummary,
  setPeriod,
  setProperty,
} from '../../store/readingsSlice'
import { useFetch } from '../../hooks/useFetch'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges'
import type { Property, SheetRow } from '../../lib/types'
import { currentPeriod, formatPeriod, periodLabel, shiftPeriod } from '../../lib/format'
import { PageHeader } from '../../components/ui/PageHeader'
import { Button, ButtonLink, IconButton } from '../../components/ui/Button'
import { Select } from '../../components/ui/Field'
import { EmptyState, ErrorState } from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/ui/Skeleton'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { cn } from '../../components/ui/cn'
import { ReadingsProgress } from '../../components/readings/ReadingsProgress'
import { ReadingRow } from '../../components/readings/ReadingRow'

const DRAFT_KEY = (period: string) => `rentora.readings.${period}`

const ReadingsPage = () => {
  useDocumentTitle('Chỉ số điện nước')
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { period, property, rows, drafts, errors, status, loadError, lastSavedAt } = useAppSelector((state) => state.readings)
  const dirtyIds = useAppSelector(selectDirtyRoomIds)
  const summary = useAppSelector(selectSheetSummary)
  const { data: propertyData } = useFetch<{ items: Property[] }>('/properties')
  const inputs = useRef(new Map<string, HTMLInputElement>())
  const [confirmGenerate, setConfirmGenerate] = useState(false)
  const [restoredFor, setRestoredFor] = useState<string | null>(null)

  useUnsavedChanges(dirtyIds.length > 0, `Có ${dirtyIds.length} phòng đã nhập nhưng chưa lưu. Vẫn rời trang?`)

  useEffect(() => {
    const promise = dispatch(fetchSheet())
    return () => promise.abort()
  }, [dispatch, period, property])

  useEffect(() => {
    if (status !== 'idle' || !rows.length || restoredFor === period) return
    setRestoredFor(period)
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY(period)) ?? 'null')
      if (saved && Object.keys(saved).length) {
        dispatch(restoreDrafts(saved))
        toast.info('Đã khôi phục số bạn nhập dở lần trước', { description: 'Bấm “Lưu chỉ số” để lưu lên hệ thống.' })
      }
    } catch {
      localStorage.removeItem(DRAFT_KEY(period))
    }
  }, [dispatch, period, rows.length, status, restoredFor])

  useEffect(() => {
    if (restoredFor !== period) return
    const dirty = Object.fromEntries(dirtyIds.map((id) => [id, drafts[id]]))
    if (dirtyIds.length) localStorage.setItem(DRAFT_KEY(period), JSON.stringify(dirty))
    else localStorage.removeItem(DRAFT_KEY(period))
  }, [dirtyIds, drafts, period, restoredFor])

  const order = useMemo(
    () => rows.filter((r) => !r.invoiced).flatMap((r) => [`${r.room._id}:electricNew`, `${r.room._id}:waterNew`]),
    [rows],
  )

  const register = useCallback(
    (key: string) => (el: HTMLInputElement | null) => {
      if (el) inputs.current.set(key, el)
      else inputs.current.delete(key)
    },
    [],
  )

  const handleKey = (key: string) => (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter' && event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    const index = order.indexOf(key)
    const step = event.key === 'ArrowUp' ? -2 : event.key === 'ArrowDown' ? 2 : 1
    const next = order[index + step]
    if (next) {
      const el = inputs.current.get(next)
      el?.focus()
      el?.select()
    }
  }

  const save = async () => {
    const result = await dispatch(saveSheet())
    if (saveSheet.fulfilled.match(result)) {
      toast.success(result.payload.message)
      localStorage.removeItem(DRAFT_KEY(period))
    } else {
      toast.error(result.payload?.message ?? 'Lưu thất bại')
      const firstError = Object.keys(result.payload?.errors ?? {})[0]
      if (firstError) {
        const el = inputs.current.get(`${firstError}:electricNew`)
        el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
        el?.focus()
      }
    }
  }

  const generate = async () => {
    const result = await dispatch(generateFromSheet())
    setConfirmGenerate(false)
    if (generateFromSheet.fulfilled.match(result)) {
      toast.success(result.payload.message, {
        action: { label: 'Xem hóa đơn', onClick: () => navigate(`/quan-ly/hoa-don?ky=${period}`) },
      })
    } else {
      toast.error(result.payload ?? 'Phát hành thất bại')
    }
  }

  const changePeriod = (delta: number) => {
    if (dirtyIds.length && !window.confirm('Các số chưa lưu của tháng này vẫn được giữ nháp trên máy. Chuyển tháng?')) return
    dispatch(setPeriod(shiftPeriod(period, delta)))
  }

  const maxPeriod = currentPeriod()
  const errorCount = Object.values(errors).filter((e) => e && Object.values(e).some(Boolean)).length
  const readyToInvoice = summary.saved - summary.invoiced
  const groups = useMemo(() => {
    const map = new Map<string, { name: string; rows: SheetRow[] }>()
    rows.forEach((row) => {
      const group = map.get(row.property._id) ?? { name: row.property.name, rows: [] }
      group.rows.push(row)
      map.set(row.property._id, group)
    })
    return [...map.values()]
  }, [rows])

  return (
    <div className="pb-28">
      <PageHeader
        title="Chỉ số điện nước"
        description="Số cũ tự lấy từ tháng trước. Gõ số mới rồi nhấn Enter để sang ô kế tiếp, mũi tên lên xuống để đổi phòng."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-field border border-line-strong bg-surface">
              <IconButton label="Tháng trước" onClick={() => changePeriod(-1)}>
                <ChevronLeft className="size-4" />
              </IconButton>
              <span className="min-w-32 text-center text-sm font-bold" aria-live="polite">
                {periodLabel(period)}
              </span>
              <IconButton label="Tháng sau" onClick={() => changePeriod(1)} disabled={period >= maxPeriod}>
                <ChevronRight className="size-4" />
              </IconButton>
            </div>
            <label htmlFor="reading-property" className="sr-only">
              Lọc theo dãy trọ
            </label>
            <Select id="reading-property" value={property} onChange={(e) => dispatch(setProperty(e.target.value))} className="h-10 w-56 text-sm">
              <option value="">Tất cả dãy trọ</option>
              {propertyData?.items.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>
        }
      />

      <ReadingsProgress period={period} summary={summary} />

      {loadError ? (
        <ErrorState message={loadError} onRetry={() => dispatch(fetchSheet())} />
      ) : status === 'loading' && !rows.length ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title={`Không có phòng nào cần ghi số tháng ${formatPeriod(period)}`}
          description="Chỉ phòng có hợp đồng đang hiệu lực mới xuất hiện ở đây."
          action={<ButtonLink to="/quan-ly/hop-dong/moi">Tạo hợp đồng</ButtonLink>}
        />
      ) : (
        <div className={cn('overflow-hidden rounded-card border border-line bg-surface', status === 'loading' && 'opacity-60')}>
          <div className="scrollbar-thin relative overflow-x-auto">
            <table className="w-full min-w-[920px] text-sm">
              <caption className="sr-only">Bảng nhập chỉ số điện nước {periodLabel(period)}</caption>
              <thead>
                <tr className="border-b border-line bg-surface-2 text-[12.5px] text-muted">
                  <th scope="col" rowSpan={2} className="px-4 py-2 text-left font-semibold">Phòng</th>
                  <th scope="colgroup" colSpan={3} className="border-l border-line px-4 pt-2.5 text-left font-semibold">
                    <span className="inline-flex items-center gap-1.5 text-volt">
                      <Zap className="size-3.5" /> Điện (kWh)
                    </span>
                  </th>
                  <th scope="colgroup" colSpan={3} className="border-l border-line px-4 pt-2.5 text-left font-semibold">
                    <span className="inline-flex items-center gap-1.5 text-water">
                      <Droplets className="size-3.5" /> Nước (m³)
                    </span>
                  </th>
                  <th scope="col" rowSpan={2} className="border-l border-line px-4 py-2 text-left font-semibold">Trạng thái</th>
                </tr>
                <tr className="border-b border-line bg-surface-2 text-[12px] text-muted">
                  <th scope="col" className="border-l border-line px-4 pb-2 text-left font-medium">Số cũ</th>
                  <th scope="col" className="px-4 pb-2 text-right font-medium">Số mới</th>
                  <th scope="col" className="px-4 pb-2 text-right font-medium">Tiêu thụ</th>
                  <th scope="col" className="border-l border-line px-4 pb-2 text-left font-medium">Số cũ</th>
                  <th scope="col" className="px-4 pb-2 text-right font-medium">Số mới</th>
                  <th scope="col" className="px-4 pb-2 text-right font-medium">Tiêu thụ</th>
                </tr>
              </thead>
              {groups.map((group) => (
                <tbody key={group.name} className="divide-y divide-line">
                  {groups.length > 1 && (
                    <tr className="bg-sunken/60">
                      <th colSpan={8} scope="rowgroup" className="px-4 py-2 text-left text-[13px] font-bold">
                        {group.name}
                      </th>
                    </tr>
                  )}
                  {group.rows.map((row) => (
                    <ReadingRow
                      key={row.room._id}
                      row={row}
                      draft={drafts[row.room._id] ?? { electricNew: '', waterNew: '' }}
                      errors={errors[row.room._id] ?? {}}
                      dirty={dirtyIds.includes(row.room._id)}
                      register={register}
                      onKeyDown={handleKey}
                    />
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        </div>
      )}

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 backdrop-blur-md lg:left-[256px]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <p className="mr-auto text-sm" aria-live="polite">
            {errorCount > 0 ? (
              <span className="font-semibold text-debt">{errorCount} phòng có số chưa hợp lệ</span>
            ) : dirtyIds.length > 0 ? (
              <span className="font-semibold">{dirtyIds.length} phòng chưa lưu</span>
            ) : lastSavedAt ? (
              <span className="text-muted">Đã lưu lúc {new Date(lastSavedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
            ) : (
              <span className="text-muted">
                {readyToInvoice > 0 ? `${readyToInvoice} phòng đã lưu số, chờ phát hành hóa đơn` : 'Chưa có thay đổi'}
              </span>
            )}
          </p>
          {dirtyIds.length > 0 && (
            <Button variant="ghost" icon={<RotateCcw className="size-4" />} onClick={() => dispatch(resetDrafts())}>
              Hoàn tác
            </Button>
          )}
          <Button variant="secondary" icon={<Save className="size-4" />} onClick={save} loading={status === 'saving'} disabled={!dirtyIds.length}>
            Lưu chỉ số
          </Button>
          <Button
            icon={<FileCheck2 className="size-4" />}
            onClick={() => setConfirmGenerate(true)}
            disabled={readyToInvoice <= 0 || dirtyIds.length > 0}
            title={dirtyIds.length > 0 ? 'Lưu chỉ số trước khi phát hành' : undefined}
          >
            Phát hành hóa đơn{readyToInvoice > 0 ? ` (${readyToInvoice})` : ''}
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmGenerate}
        onClose={() => setConfirmGenerate(false)}
        onConfirm={generate}
        loading={status === 'generating'}
        title={`Phát hành hóa đơn tháng ${formatPeriod(period)}?`}
        confirmLabel={`Phát hành ${readyToInvoice} hóa đơn`}
        message={
          <>
            Hệ thống tính tiền phòng, điện, nước và phí dịch vụ cho <b>{readyToInvoice} phòng</b> đã có chỉ số. Sau khi phát hành, chỉ số các phòng này
            bị khóa. Muốn sửa thì hủy hóa đơn ở trang{' '}
            <Link to="/quan-ly/hoa-don" className="font-semibold text-plate underline">
              Hóa đơn
            </Link>{' '}
            rồi phát hành lại.
          </>
        }
      />
    </div>
  )
}

export default ReadingsPage
