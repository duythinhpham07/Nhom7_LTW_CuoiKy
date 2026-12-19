import type { Room } from '../../lib/types'
import { formatDate, formatVND } from '../../lib/format'
import { RoomPlate } from '../ui/RoomPlate'
import { Avatar } from '../ui/Avatar'
import type { TenantPick } from './TenantPicker'

interface Props {
  room: Room | null
  tenant: TenantPick | null
  period?: { startDate: string; endDate: string; dueAtSigning: number }
}

export const ContractSummary = ({ room, tenant, period }: Props) => (
  <aside className="h-fit rounded-card border border-line bg-surface p-5 lg:sticky lg:top-6" aria-label="Tóm tắt hợp đồng">
    <p className="text-sm font-bold">Tóm tắt</p>
    <dl className="mt-4 flex flex-col gap-4 text-sm">
      <div>
        <dt className="text-xs font-semibold text-muted">Phòng</dt>
        <dd className="mt-1">
          {room ? (
            <span className="flex items-center gap-2.5">
              <RoomPlate code={room.code} size="sm" />
              <span className="truncate">{typeof room.property === 'string' ? '' : room.property.name}</span>
            </span>
          ) : (
            <span className="text-muted">Chưa chọn</span>
          )}
        </dd>
      </div>
      <div>
        <dt className="text-xs font-semibold text-muted">Người thuê</dt>
        <dd className="mt-1">
          {tenant ? (
            <span className="flex items-center gap-2.5">
              <Avatar name={tenant.name} size="sm" />
              <span>
                <span className="block font-semibold">{tenant.name}</span>
                <span className="text-xs text-muted">{tenant.phone}</span>
              </span>
            </span>
          ) : (
            <span className="text-muted">Chưa chọn</span>
          )}
        </dd>
      </div>
      {period && (
        <>
          <div>
            <dt className="text-xs font-semibold text-muted">Thời hạn</dt>
            <dd className="mt-1 font-semibold tnum">
              {formatDate(period.startDate)} – {formatDate(period.endDate)}
            </dd>
          </div>
          <div className="border-t border-dashed border-line-strong pt-4">
            <dt className="text-xs font-semibold text-muted">Thu khi ký</dt>
            <dd className="mt-1 text-xl font-bold tnum">{formatVND(period.dueAtSigning)}</dd>
            <p className="text-xs text-muted">Tháng đầu và tiền cọc</p>
          </div>
        </>
      )}
    </dl>
  </aside>
)
