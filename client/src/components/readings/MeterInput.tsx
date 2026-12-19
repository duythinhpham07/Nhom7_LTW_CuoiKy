import type { KeyboardEvent } from 'react'
import { useAppDispatch } from '../../store'
import { setDraft, validateField, type MeterField } from '../../store/readingsSlice'
import type { SheetRow } from '../../lib/types'
import { formatNumber } from '../../lib/format'
import { cn } from '../ui/cn'

interface MeterInputProps {
  row: SheetRow
  field: MeterField
  value: string
  error?: string
  register: (el: HTMLInputElement | null) => void
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void
}

export const MeterInput = ({ row, field, value, error, register, onKeyDown }: MeterInputProps) => {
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
