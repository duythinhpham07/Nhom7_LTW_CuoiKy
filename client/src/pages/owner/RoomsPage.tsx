import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { DoorOpen, Pencil, Plus, Search } from 'lucide-react'
import { useFetch } from '../../hooks/useFetch'
import { useDebounce } from '../../hooks/useDebounce'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import type { Paged, Property, Room, RoomStatus } from '../../lib/types'
import { ROOM_STATUS } from '../../lib/constants'
import { formatDate, formatVND, relativeDays } from '../../lib/format'
import { PageHeader } from '../../components/ui/PageHeader'
import { RoomPlate } from '../../components/ui/RoomPlate'
import { Badge } from '../../components/ui/Badge'
import { Button, IconButton } from '../../components/ui/Button'
import { Select } from '../../components/ui/Field'
import { Segmented } from '../../components/ui/Segmented'
import { Pagination } from '../../components/ui/Pagination'
import { EmptyState, ErrorState } from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/ui/Skeleton'
import { RoomFormModal } from '../../components/owner/RoomFormModal'
import { cn } from '../../components/ui/cn'

const RoomsPage = () => {
  useDocumentTitle('Phòng')
  const [params, setParams] = useSearchParams()
  const status = (params.get('trang-thai') ?? '') as RoomStatus | ''
  const property = params.get('day') ?? ''
  const page = Number(params.get('trang') ?? 1)
  const [keyword, setKeyword] = useState('')
  const q = useDebounce(keyword.trim(), 300)
  const [editing, setEditing] = useState<Room | null | 'new'>(null)

  const properties = useFetch<{ items: Property[] }>('/properties')
  const rooms = useFetch<Paged<Room>>('/rooms', { status, property, q, page, limit: 12 })

  const update = (patch: Record<string, string>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
        if (!('trang' in patch)) next.delete('trang')
        return next
      },
      { replace: true },
    )

  const totals = properties.data?.items.reduce(
    (acc, p) => ({
      all: acc.all + (p.roomCount ?? 0),
      vacant: acc.vacant + (p.vacantCount ?? 0),
      occupied: acc.occupied + (p.occupiedCount ?? 0),
      maintenance: acc.maintenance + (p.maintenanceCount ?? 0),
    }),
    { all: 0, vacant: 0, occupied: 0, maintenance: 0 },
  )

  return (
    <div>
      <PageHeader
        title="Phòng"
        description="Trạng thái Đang thuê tự bật khi tạo hợp đồng và tự tắt khi kết thúc hợp đồng."
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setEditing('new')} disabled={!properties.data?.items.length}>
            Thêm phòng
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <Segmented
          label="Lọc trạng thái phòng"
          value={status}
          onChange={(v) => update({ 'trang-thai': v })}
          options={[
            { value: '' as const, label: 'Tất cả', count: totals?.all },
            { value: 'occupied' as const, label: 'Đang thuê', count: totals?.occupied },
            { value: 'vacant' as const, label: 'Trống', count: totals?.vacant },
            { value: 'maintenance' as const, label: 'Đang sửa', count: totals?.maintenance },
          ]}
        />
        <div className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <label htmlFor="room-search" className="sr-only">
              Tìm mã phòng
            </label>
            <input
              id="room-search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm mã phòng"
              className="h-10 w-full rounded-field border border-line-strong bg-surface pl-9 pr-3 text-sm focus:border-plate focus:outline-none focus:ring-3 focus:ring-plate/20"
            />
          </div>
          <label htmlFor="room-property" className="sr-only">
            Dãy trọ
          </label>
          <Select id="room-property" value={property} onChange={(e) => update({ day: e.target.value })} className="h-10 w-auto text-sm">
            <option value="">Mọi dãy trọ</option>
            {properties.data?.items.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {rooms.error ? (
        <ErrorState message={rooms.error.message} onRetry={rooms.refetch} />
      ) : rooms.loading && !rooms.data ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : !rooms.data?.items.length ? (
        <EmptyState icon={<DoorOpen />} title="Không có phòng nào" description="Đổi bộ lọc hoặc thêm phòng mới vào dãy trọ." />
      ) : (
        <div className={cn('overflow-hidden rounded-card border border-line bg-surface', rooms.loading && 'opacity-60')}>
          <div className="scrollbar-thin relative overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <caption className="sr-only">Danh sách phòng</caption>
              <thead className="border-b border-line bg-surface-2 text-left text-[12.5px] text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Phòng</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Người thuê</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Giá thuê</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Diện tích</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Trạng thái</th>
                  <th scope="col" className="px-4 py-3"><span className="sr-only">Thao tác</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rooms.data.items.map((room) => {
                  const propertyName = typeof room.property === 'string' ? '' : room.property.name
                  const contract = room.activeContract
                  return (
                    <tr key={room._id} className="hover:bg-surface-2">
                      <td className="px-4 py-3">
                        <Link to={`/quan-ly/phong/${room._id}`} className="flex items-center gap-3">
                          <RoomPlate code={room.code} size="sm" />
                          <span className="min-w-0">
                            <span className="block truncate font-semibold hover:text-plate">{propertyName}</span>
                            <span className="text-xs text-muted">Tầng {room.floor}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        {contract ? (
                          <>
                            <p className="font-medium">{contract.tenant.name}</p>
                            <p className="text-xs text-muted">
                              Hết hạn {formatDate(contract.endDate)}
                              {new Date(contract.endDate).getTime() - Date.now() < 30 * 86400000 && (
                                <span className="font-semibold text-wait"> ({relativeDays(contract.endDate)})</span>
                              )}
                            </p>
                          </>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tnum">{formatVND(room.price)}</td>
                      <td className="px-4 py-3 text-right tnum">{room.area} m²</td>
                      <td className="px-4 py-3">
                        <Badge tone={ROOM_STATUS[room.status].tone}>{ROOM_STATUS[room.status].label}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <IconButton label={`Sửa phòng ${room.code}`} size="sm" onClick={() => setEditing(room)}>
                          <Pencil className="size-4" />
                        </IconButton>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {rooms.data && <Pagination pagination={rooms.data.pagination} onChange={(p) => update({ trang: String(p) })} label="phòng" />}

      {editing && (
        <RoomFormModal
          room={editing === 'new' ? null : editing}
          properties={properties.data?.items ?? []}
          defaultProperty={property}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            rooms.refetch()
            properties.refetch()
          }}
        />
      )}
    </div>
  )
}

export default RoomsPage
