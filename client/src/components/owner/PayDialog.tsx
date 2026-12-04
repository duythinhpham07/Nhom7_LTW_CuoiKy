import { useState } from 'react'
import { Banknote, Landmark } from 'lucide-react'
import type { Invoice } from '../../lib/types'
import { formatPeriod, formatVND } from '../../lib/format'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { RoomPlate } from '../ui/RoomPlate'
import { cn } from '../ui/cn'

interface PayDialogProps {
  invoice: Pick<Invoice, '_id' | 'code' | 'total' | 'period' | 'room' | 'tenant'> | null
  loading?: boolean
  onClose: () => void
  onConfirm: (method: 'cash' | 'transfer') => void
}

const METHODS = [
  { value: 'cash' as const, label: 'Tiền mặt', icon: Banknote },
  { value: 'transfer' as const, label: 'Chuyển khoản', icon: Landmark },
]

export const PayDialog = ({ invoice, loading, onClose, onConfirm }: PayDialogProps) => {
  const [method, setMethod] = useState<'cash' | 'transfer'>('transfer')
  return (
    <Modal
      open={Boolean(invoice)}
      onClose={onClose}
      title="Xác nhận đã thu tiền"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Hủy
          </Button>
          <Button onClick={() => onConfirm(method)} loading={loading}>
            Đánh dấu đã thu
          </Button>
        </>
      }
    >
      {invoice && (
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3 rounded-xl bg-sunken p-4">
            <RoomPlate code={invoice.room.code} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{invoice.tenant.name}</p>
              <p className="text-xs text-muted">Tháng {formatPeriod(invoice.period)}</p>
            </div>
            <p className="text-lg font-bold tnum">{formatVND(invoice.total)}</p>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-ink-2">Hình thức thanh toán</legend>
            <div className="grid grid-cols-2 gap-2">
              {METHODS.map(({ value, label, icon: Icon }) => (
                <label
                  key={value}
                  className={cn(
                    'flex cursor-pointer items-center gap-2.5 rounded-xl border-2 px-4 py-3 text-sm font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus',
                    method === value ? 'border-plate bg-plate-soft text-plate' : 'border-line hover:border-line-strong',
                  )}
                >
                  <input type="radio" name="method" className="sr-only" checked={method === value} onChange={() => setMethod(value)} />
                  <Icon className="size-5" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      )}
    </Modal>
  )
}
