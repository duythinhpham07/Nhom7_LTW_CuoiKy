import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, Droplets, FileCheck2, Lock, RotateCcw, Save, Zap } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '../../store'
import {
  fetchSheet,
  generateFromSheet,
  resetDrafts,
  restoreDrafts,
  saveSheet,
  selectDirtyRoomIds,
  selectSheetSummary,
  setDraft,
  setPeriod,
  setProperty,
  validateField,
  type MeterField,
} from '../../store/readingsSlice'
import { useFetch } from '../../hooks/useFetch'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges'
import type { Property, SheetRow } from '../../lib/types'
import { currentPeriod, formatNumber, formatPeriod, periodLabel, shiftPeriod } from '../../lib/format'
import { PageHeader } from '../../components/ui/PageHeader'
import { RoomPlate } from '../../components/ui/RoomPlate'
import { Odometer } from '../../components/ui/Odometer'
import { Button, ButtonLink, IconButton } from '../../components/ui/Button'
import { Select } from '../../components/ui/Field'
import { Badge } from '../../components/ui/Badge'
import { EmptyState, ErrorState } from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/ui/Skeleton'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { cn } from '../../components/ui/cn'

const DRAFT_KEY = (period: string) => `rentora.readings.${period}`

const parse = (text?: string) => {
  const clean = (text ?? '').replace(/[\s.,]/g, '')
  return /^\d+$/.test(clean) ? Number(clean) : null
}

const Usage = ({ used, previous, unit }: { used: number | null; previous: number | null; unit: string }) => {
  if (used === null) return <span className="text-muted">–</span>
  const diff = previous ? (used - previous) / previous : 0
  const big = previous !== null && Math.abs(diff) >= 0.3
  return (
    <span className="inline-flex flex-col items-end leading-tight">
      <span className="font-bold tnum">
        {formatNumber(used)} <span className="text-xs font-medium text-muted">{unit}</span>
      </span>
      {previous !== null && (
        <span
          className={cn('inline-flex items-center gap-0.5 whitespace-nowrap text-[11px] font-semibold tnum', big ? 'text-wait' : 'text-muted')}
          title={`Tháng trước dùng ${formatNumber(previous)} ${unit}`}
        >
          {diff >= 0 ? <ArrowUpRight className="size-3" aria-hidden="true" /> : <ArrowDownRight className="size-3" aria-hidden="true" />}
          <span className="sr-only">{diff >= 0 ? 'Tăng' : 'Giảm'}</span>
          {Math.abs(Math.round(diff * 100))}%<span className="sr-only"> so với tháng trước</span>
        </span>
      )}
    </span>
  )
}

interface MeterInputProps {
  row: SheetRow
  field: MeterField
  value: string
  error?: string
  register: (el: HTMLInputElement | null) => void
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void
}

const MeterInput = ({ row, field, value, error, register, onKeyDown }: MeterInputProps) => {
  const dispatch = useAppDispatch()
  const roomId = row.room._id
  const label = `${field === 'electricNew' ? 'Số điện mới' : 'Số nước mới'} phòng ${row.room.code}, ${row.property.name}`
  const errorId = `${roomId}-${field}-error`
  return (
    <div className="flex flex-col items-end">
      <input
        ref={register}
        inputMode="numeric"
        autoComplete="off"
        aria-label={label}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? errorId : undefined}
        disabled={row.invoiced}
        value={value}
        placeholder={formatNumber(field === 'electricNew' ? row.electricOld : row.waterOld)}
        onChange={(event) => dispatch(setDraft({ roomId, field, value: event.target.value }))}
        onBlur={() => dispatch(validateField({ roomId, field }))}
        onKeyDown={onKeyDown}
        className={cn(
          'h-10 w-[112px] rounded-[9px] border bg-surface px-3 text-right text-[15px] font-semibold tnum transition-[border-color,box-shadow] placeholder:font-normal placeholder:text-muted/50 focus:outline-none focus:ring-3',
          error ? 'border-debt bg-debt-soft/40 focus:ring-debt/20' : 'border-line-strong focus:border-plate focus:ring-plate/20',
          row.invoiced && 'cursor-not-allowed border-transparent bg-sunken text-muted',
        )}
      />
      {error && (
        <p id={errorId} role="alert" className="mt-1 max-w-[150px] text-right text-[11.5px] font-semibold leading-tight text-debt">
          {error}
        </p>
      )}
    </div>
  )
}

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

      <div className="mb-5 grid gap-3 sm:grid-cols-4">
        <div className="rounded-card border border-line bg-surface p-4 sm:col-span-2">
          <div className="flex items-baseline justify-between">
            <p className="text-sm font-semibold text-muted">Tiến độ tháng {formatPeriod(period)}</p>
            <p className="text-sm font-bold tnum">
              {summary.filled}/{summary.total} phòng
            </p>
          </div>
          <div className="mt-2.5 flex h-2.5 gap-[2px] overflow-hidden rounded-full bg-sunken">
            <span className="bg-ok" style={{ width: `${summary.total ? (summary.invoiced / summary.total) * 100 : 0}%` }} />
            <span className="bg-plate" style={{ width: `${summary.total ? ((summary.saved - summary.invoiced) / summary.total) * 100 : 0}%` }} />
            <span className="bg-plate/35" style={{ width: `${summary.total ? (Math.max(0, summary.filled - summary.saved) / summary.total) * 100 : 0}%` }} />
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 text-xs text-muted">
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-ok" />Có hóa đơn {summary.invoiced}</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-plate" />Đã lưu {summary.saved - summary.invoiced}</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-plate/35" />Đang nhập {Math.max(0, summary.filled - summary.saved)}</span>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-card border border-line bg-surface p-4">
          <span className="flex size-10 items-center justify-center rounded-xl bg-volt-soft text-volt">
            <Zap className="size-5" />
          </span>
          <div>
            <p className="text-xs font-semibold text-muted">Tổng điện</p>
            <p className="text-xl font-bold tnum">{formatNumber(summary.kwh)} kWh</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-card border border-line bg-surface p-4">
          <span className="flex size-10 items-center justify-center rounded-xl bg-water-soft text-water">
            <Droplets className="size-5" />
          </span>
          <div>
            <p className="text-xs font-semibold text-muted">Tổng nước</p>
            <p className="text-xl font-bold tnum">{formatNumber(summary.m3)} m³</p>
          </div>
        </div>
      </div>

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
                  {group.rows.map((row) => {
                    const id = row.room._id
                    const draft = drafts[id] ?? { electricNew: '', waterNew: '' }
                    const rowErrors = errors[id] ?? {}
                    const e = parse(draft.electricNew)
                    const w = parse(draft.waterNew)
                    const dirty = dirtyIds.includes(id)
                    const hasError = Object.values(rowErrors).some(Boolean)
                    return (
                      <tr key={id} className={cn('align-top transition-colors', hasError ? 'bg-debt-soft/50' : dirty && 'bg-plate-soft/40')}>
                        <th scope="row" className={cn('px-4 py-3 text-left font-normal', hasError && 'shadow-[inset_3px_0_0_var(--debt)]')}>
                          <div className="flex items-center gap-3">
                            <RoomPlate code={row.room.code} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate font-semibold">{row.tenant.name}</p>
                              <p className="text-xs text-muted">{row.contract.occupants} người ở</p>
                            </div>
                          </div>
                          {rowErrors.room && <p className="mt-1 text-xs font-semibold text-debt">{rowErrors.room}</p>}
                        </th>
                        <td className="border-l border-line px-4 py-3">
                          <Odometer value={row.electricOld} digits={5} size="sm" label={`Số điện cũ ${row.electricOld}`} />
                        </td>
                        <td className="px-4 py-3">
                          <MeterInput
                            row={row}
                            field="electricNew"
                            value={draft.electricNew}
                            error={rowErrors.electricNew}
                            register={register(`${id}:electricNew`)}
                            onKeyDown={handleKey(`${id}:electricNew`)}
                          />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Usage used={e !== null && e >= row.electricOld ? e - row.electricOld : null} previous={row.previousElectricUsed} unit="kWh" />
                        </td>
                        <td className="border-l border-line px-4 py-3">
                          <Odometer value={row.waterOld} digits={4} size="sm" label={`Số nước cũ ${row.waterOld}`} />
                        </td>
                        <td className="px-4 py-3">
                          <MeterInput
                            row={row}
                            field="waterNew"
                            value={draft.waterNew}
                            error={rowErrors.waterNew}
                            register={register(`${id}:waterNew`)}
                            onKeyDown={handleKey(`${id}:waterNew`)}
                          />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Usage used={w !== null && w >= row.waterOld ? w - row.waterOld : null} previous={row.previousWaterUsed} unit="m³" />
                        </td>
                        <td className="border-l border-line px-4 py-3.5">
                          {row.invoiced ? (
                            <Badge tone="ok">
                              <Lock className="size-3" /> Có hóa đơn
                            </Badge>
                          ) : dirty ? (
                            <Badge tone="plate">Chưa lưu</Badge>
                          ) : row.readingId ? (
                            <Badge tone="neutral">Đã lưu</Badge>
                          ) : (
                            <Badge tone="wait">Chưa nhập</Badge>
                          )}
                        </td>
                      </tr>
                    )
                  })}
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
