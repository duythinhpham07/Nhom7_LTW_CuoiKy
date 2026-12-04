import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ArrowLeft, MapPin, Pencil, Plus, Trash2 } from 'lucide-react'
import { useFetch } from '../../hooks/useFetch'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { api } from '../../lib/api'
import type { Paged, Property, Room } from '../../lib/types'
import { ROOM_STATUS } from '../../lib/constants'
import { formatMillion, formatNumber, formatVND } from '../../lib/format'
import { RoomPlate } from '../../components/ui/RoomPlate'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { PageSpinner } from '../../components/ui/Spinner'
import { EmptyState, ErrorState } from '../../components/ui/EmptyState'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { PropertyFormModal } from '../../components/owner/PropertyFormModal'
import { RoomFormModal } from '../../components/owner/RoomFormModal'
import { cn } from '../../components/ui/cn'

const tileTone = {
  vacant: 'border-l-ok',
  occupied: 'border-l-plate',
  maintenance: 'border-l-wait',
}

const PropertyDetailPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const property = useFetch<{ property: Property }>(id ? `/properties/${id}` : null)
  const rooms = useFetch<Paged<Room>>('/rooms', { property: id, limit: 200 })
  const allProperties = useFetch<{ items: Property[] }>('/properties')
  const [editing, setEditing] = useState(false)
  const [addingRoom, setAddingRoom] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const p = property.data?.property
  useDocumentTitle(p?.name ?? 'Dãy trọ')

  const floors = useMemo(() => {
    const map = new Map<number, Room[]>()
    rooms.data?.items.forEach((room) => map.set(room.floor, [...(map.get(room.floor) ?? []), room]))
    return [...map.entries()].sort((a, b) => b[0] - a[0])
  }, [rooms.data])

  if (property.loading && !p) return <PageSpinner />
  if (property.error || !p) return <ErrorState message={property.error?.message ?? 'Không tìm thấy dãy trọ'} />

  const counts = (rooms.data?.items ?? []).reduce(
    (acc, r) => ({ ...acc, [r.status]: acc[r.status] + 1 }),
    { vacant: 0, occupied: 0, maintenance: 0 },
  )
  const monthlyRent = (rooms.data?.items ?? []).filter((r) => r.status === 'occupied').reduce((sum, r) => sum + r.price, 0)

  const remove = async () => {
    setDeleting(true)
    try {
      await api.delete(`/properties/${p._id}`)
      toast.success(`Đã xóa ${p.name}`)
      navigate('/quan-ly/day-tro', { replace: true })
    } catch (error) {
      toast.error((error as Error).message)
      setConfirmDelete(false)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <Link to="/quan-ly/day-tro" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Dãy trọ
      </Link>

      <header className="mt-3 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-[30px] font-bold">{p.name}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
            <MapPin className="size-4" /> {p.address}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" className="text-debt hover:bg-debt-soft hover:text-debt" icon={<Trash2 className="size-4" />} onClick={() => setConfirmDelete(true)}>
            Xóa
          </Button>
          <Button variant="secondary" icon={<Pencil className="size-4" />} onClick={() => setEditing(true)}>
            Sửa thông tin
          </Button>
          <Button icon={<Plus className="size-4" />} onClick={() => setAddingRoom(true)}>
            Thêm phòng
          </Button>
        </div>
      </header>

      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line md:grid-cols-5">
        {[
          { label: 'Đang thuê', value: `${counts.occupied} phòng` },
          { label: 'Còn trống', value: `${counts.vacant} phòng` },
          { label: 'Tiền phòng/tháng', value: formatVND(monthlyRent) },
          { label: 'Điện', value: p.electricMode === 'tiered' ? 'Bậc thang EVN' : `${formatNumber(p.electricPrice)} đ/kWh` },
          { label: 'Nước, dịch vụ', value: `${formatNumber(p.waterPrice)} đ, ${formatMillion(p.serviceFee)}` },
        ].map((item) => (
          <div key={item.label} className="bg-surface px-4 py-3.5">
            <dt className="text-xs font-semibold text-muted">{item.label}</dt>
            <dd className="mt-0.5 font-bold tnum">{item.value}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-8" aria-labelledby="plan-title">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="plan-title" className="text-xl font-bold">
            Sơ đồ phòng
          </h2>
          <div className="flex gap-3 text-xs text-muted">
            {(['occupied', 'vacant', 'maintenance'] as const).map((s) => (
              <span key={s} className="flex items-center gap-1.5">
                <span className={cn('h-3 w-1 rounded-full', s === 'occupied' ? 'bg-plate' : s === 'vacant' ? 'bg-ok' : 'bg-wait')} />
                {ROOM_STATUS[s].label}
              </span>
            ))}
          </div>
        </div>
        {rooms.loading && !rooms.data ? (
          <PageSpinner />
        ) : floors.length === 0 ? (
          <EmptyState title="Dãy này chưa có phòng" description="Thêm phòng để bắt đầu cho thuê." action={<Button onClick={() => setAddingRoom(true)}>Thêm phòng</Button>} />
        ) : (
          <div className="flex flex-col gap-3">
            {floors.map(([floor, list]) => (
              <div key={floor} className="grid grid-cols-[44px_1fr] items-stretch gap-3">
                <div className="flex items-center justify-center rounded-xl bg-sunken text-sm font-bold text-muted">T{floor}</div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {list.map((room) => (
                    <Link
                      key={room._id}
                      to={`/quan-ly/phong/${room._id}`}
                      className={cn(
                        'flex items-center gap-3 rounded-xl border border-l-4 border-line bg-surface p-3 transition-colors hover:border-line-strong',
                        tileTone[room.status],
                      )}
                    >
                      <RoomPlate code={room.code} size="sm" muted={room.status !== 'occupied'} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {room.activeContract?.tenant.name ?? (room.status === 'maintenance' ? 'Đang sửa chữa' : 'Phòng trống')}
                        </p>
                        <p className="text-xs text-muted tnum">
                          {formatMillion(room.price)}, {room.area} m²
                        </p>
                      </div>
                      {room.status === 'vacant' && <Badge tone="ok" dot={false}>Trống</Badge>}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {editing && (
        <PropertyFormModal
          open
          property={p}
          onClose={() => setEditing(false)}
          onSaved={(saved) => {
            property.setData({ property: { ...p, ...saved } })
            setEditing(false)
          }}
        />
      )}
      {addingRoom && (
        <RoomFormModal
          properties={allProperties.data?.items ?? [p]}
          defaultProperty={p._id}
          onClose={() => setAddingRoom(false)}
          onSaved={() => {
            setAddingRoom(false)
            rooms.refetch()
          }}
        />
      )}
      <ConfirmDialog
        open={confirmDelete}
        danger
        title={`Xóa ${p.name}?`}
        message="Toàn bộ phòng trong dãy cũng bị xóa. Dãy còn hợp đồng đang hiệu lực thì không xóa được."
        confirmLabel="Xóa dãy trọ"
        loading={deleting}
        onClose={() => setConfirmDelete(false)}
        onConfirm={remove}
      />
    </div>
  )
}

export default PropertyDetailPage
