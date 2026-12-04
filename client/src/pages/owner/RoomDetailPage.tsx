import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ArrowLeft, FileSignature, Hammer, Pencil, Trash2, Undo2 } from 'lucide-react'
import { useFetch } from '../../hooks/useFetch'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { api } from '../../lib/api'
import type { Contract, Property, Room } from '../../lib/types'
import { ROOM_STATUS } from '../../lib/constants'
import { formatDate, formatVND } from '../../lib/format'
import { Gallery } from '../../components/rooms/Gallery'
import { RoomPlate } from '../../components/ui/RoomPlate'
import { Badge } from '../../components/ui/Badge'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { Avatar } from '../../components/ui/Avatar'
import { PageSpinner } from '../../components/ui/Spinner'
import { ErrorState } from '../../components/ui/EmptyState'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { RoomFormModal } from '../../components/owner/RoomFormModal'

const RoomDetailPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data, loading, error, refetch } = useFetch<{ room: Room & { property: Property }; contracts: Contract[] }>(id ? `/rooms/${id}` : null)
  const properties = useFetch<{ items: Property[] }>('/properties')
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const room = data?.room
  useDocumentTitle(room ? `Phòng ${room.code}` : 'Phòng')

  if (loading && !room) return <PageSpinner />
  if (error || !room || !data) return <ErrorState message={error?.message ?? 'Không tìm thấy phòng'} />

  const active = data.contracts.find((c) => c.status === 'active')

  const setStatus = async (status: 'vacant' | 'maintenance') => {
    setBusy(true)
    try {
      await api.patch(`/rooms/${room._id}/status`, { status })
      toast.success(status === 'maintenance' ? `Phòng ${room.code} chuyển sang Đang sửa` : `Phòng ${room.code} đã trống, khách có thể thấy trên trang tìm phòng`)
      refetch()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await api.delete(`/rooms/${room._id}`)
      toast.success(`Đã xóa phòng ${room.code}`)
      navigate('/quan-ly/phong', { replace: true })
    } catch (err) {
      toast.error((err as Error).message)
      setConfirmDelete(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <Link to="/quan-ly/phong" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Danh sách phòng
      </Link>

      <header className="mt-3 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <RoomPlate code={room.code} size="lg" />
          <div>
            <Link to={`/quan-ly/day-tro/${room.property._id}`} className="text-sm font-semibold text-muted hover:text-plate">
              {room.property.name}
            </Link>
            <div className="mt-1 flex items-center gap-3">
              <h1 className="text-[28px] font-bold">Phòng {room.code}</h1>
              <Badge tone={ROOM_STATUS[room.status].tone}>{ROOM_STATUS[room.status].label}</Badge>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {room.status === 'vacant' && (
            <>
              <Button variant="secondary" icon={<Hammer className="size-4" />} onClick={() => setStatus('maintenance')} loading={busy}>
                Chuyển sang đang sửa
              </Button>
              <ButtonLink to={`/quan-ly/hop-dong/moi?phong=${room._id}`} icon={<FileSignature className="size-4" />}>
                Tạo hợp đồng
              </ButtonLink>
            </>
          )}
          {room.status === 'maintenance' && (
            <Button icon={<Undo2 className="size-4" />} onClick={() => setStatus('vacant')} loading={busy}>
              Sửa xong, mở cho thuê
            </Button>
          )}
          <Button variant="secondary" icon={<Pencil className="size-4" />} onClick={() => setEditing(true)}>
            Sửa
          </Button>
        </div>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Gallery images={room.images} alt={`Phòng ${room.code}`} />
          <Card className="p-5 sm:p-6">
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                ['Giá thuê', formatVND(room.price)],
                ['Diện tích', `${room.area} m²`],
                ['Tầng', String(room.floor)],
                ['Ở tối đa', `${room.maxPeople} người`],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs font-semibold text-muted">{label}</dt>
                  <dd className="mt-0.5 font-bold tnum">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-[15px] leading-relaxed text-ink-2">{room.description || 'Chưa có mô tả.'}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {room.amenities.map((a) => (
                <span key={a} className="rounded-md bg-sunken px-2 py-1 text-xs font-medium text-ink-2">
                  {a}
                </span>
              ))}
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="Người đang ở" />
            {active ? (
              <div className="p-5">
                <div className="flex items-center gap-3">
                  <Avatar name={active.tenant.name} />
                  <div>
                    <p className="font-semibold">{active.tenant.name}</p>
                    <p className="text-sm text-muted">{active.tenant.phone}</p>
                  </div>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-muted">Từ ngày</dt>
                    <dd className="font-semibold">{formatDate(active.startDate)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Đến ngày</dt>
                    <dd className="font-semibold">{formatDate(active.endDate)}</dd>
                  </div>
                </dl>
                <ButtonLink to={`/quan-ly/hop-dong/${active._id}`} variant="secondary" block className="mt-4">
                  Xem hợp đồng {active.code}
                </ButtonLink>
              </div>
            ) : (
              <p className="p-5 text-sm text-muted">Phòng chưa có người thuê.</p>
            )}
          </Card>

          <Card>
            <CardHeader title="Lịch sử thuê" description={`${data.contracts.length} hợp đồng`} />
            <ol className="mt-3 divide-y divide-line">
              {data.contracts.map((c) => (
                <li key={c._id}>
                  <Link to={`/quan-ly/hop-dong/${c._id}`} className="flex items-center justify-between gap-3 px-5 py-3 text-sm hover:bg-surface-2">
                    <span>
                      <span className="block font-semibold">{c.tenant.name}</span>
                      <span className="text-xs text-muted">
                        {formatDate(c.startDate)} – {formatDate(c.endedAt ?? c.endDate)}
                      </span>
                    </span>
                    <Badge tone={c.status === 'active' ? 'plate' : 'neutral'}>{c.status === 'active' ? 'Hiệu lực' : 'Đã kết thúc'}</Badge>
                  </Link>
                </li>
              ))}
              {!data.contracts.length && <li className="px-5 py-4 text-sm text-muted">Chưa có hợp đồng nào.</li>}
            </ol>
          </Card>

          {!data.contracts.length && (
            <Button variant="ghost" className="text-debt hover:bg-debt-soft hover:text-debt" icon={<Trash2 className="size-4" />} onClick={() => setConfirmDelete(true)}>
              Xóa phòng này
            </Button>
          )}
        </div>
      </div>

      {editing && (
        <RoomFormModal
          room={{ ...room, property: room.property._id }}
          properties={properties.data?.items ?? [room.property]}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false)
            refetch()
          }}
        />
      )}
      <ConfirmDialog
        open={confirmDelete}
        danger
        title={`Xóa phòng ${room.code}?`}
        message="Phòng chưa từng có hợp đồng nên có thể xóa hẳn."
        confirmLabel="Xóa phòng"
        loading={busy}
        onClose={() => setConfirmDelete(false)}
        onConfirm={remove}
      />
    </div>
  )
}

export default RoomDetailPage
