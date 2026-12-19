import type { KeyboardEvent } from 'react'
import { Lock } from 'lucide-react'
import type { MeterField } from '../../store/readingsSlice'
import type { SheetRow } from '../../lib/types'
import { RoomPlate } from '../ui/RoomPlate'
import { Odometer } from '../ui/Odometer'
import { Badge } from '../ui/Badge'
import { cn } from '../ui/cn'
import { MeterInput } from './MeterInput'
import { Usage } from './Usage'

const parse = (text?: string) => {
  const clean = (text ?? '').replace(/[\s.,]/g, '')
  return /^\d+$/.test(clean) ? Number(clean) : null
}

interface Props {
  row: SheetRow
  draft: { electricNew: string; waterNew: string }
  errors: Partial<Record<MeterField | 'room', string>>
  dirty: boolean
  register: (key: string) => (el: HTMLInputElement | null) => void
  onKeyDown: (key: string) => (event: KeyboardEvent<HTMLInputElement>) => void
}

export const ReadingRow = ({ row, draft, errors, dirty, register, onKeyDown }: Props) => {
  const id = row.room._id
  const e = parse(draft.electricNew)
  const w = parse(draft.waterNew)
  const hasError = Object.values(errors).some(Boolean)
  return (
    <tr className={cn('align-top transition-colors', hasError ? 'bg-debt-soft/50' : dirty && 'bg-plate-soft/40')}>
      <th scope="row" className={cn('px-4 py-3 text-left font-normal', hasError && 'shadow-[inset_3px_0_0_var(--debt)]')}>
        <div className="flex items-center gap-3">
          <RoomPlate code={row.room.code} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-semibold">{row.tenant.name}</p>
            <p className="text-xs text-muted">{row.contract.occupants} người ở</p>
          </div>
        </div>
        {errors.room && <p className="mt-1 text-xs font-semibold text-debt">{errors.room}</p>}
      </th>
      <td className="border-l border-line px-4 py-3">
        <Odometer value={row.electricOld} digits={5} size="sm" label={`Số điện cũ ${row.electricOld}`} />
      </td>
      <td className="px-4 py-3">
        <MeterInput
          row={row}
          field="electricNew"
          value={draft.electricNew}
          error={errors.electricNew}
          register={register(`${id}:electricNew`)}
          onKeyDown={onKeyDown(`${id}:electricNew`)}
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
          error={errors.waterNew}
          register={register(`${id}:waterNew`)}
          onKeyDown={onKeyDown(`${id}:waterNew`)}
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
}
