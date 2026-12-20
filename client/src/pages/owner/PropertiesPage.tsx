import { useState } from 'react'
import { Link } from 'react-router'
import { Building2, MapPin, Plus, Zap } from 'lucide-react'
import { useFetch } from '../../hooks/useFetch'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { assetUrl } from '../../lib/api'
import type { Property } from '../../lib/types'
import { formatNumber, formatVND } from '../../lib/format'
import { PageHeader } from '../../components/ui/PageHeader'
import { Button } from '../../components/ui/Button'
import { EmptyState, ErrorState } from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/ui/Skeleton'
import { PropertyFormModal } from '../../components/owner/PropertyFormModal'

const PropertiesPage = () => {
  useDocumentTitle('Dãy trọ')
  const { data, loading, error, refetch } = useFetch<{ items: Property[] }>('/properties')
  const [creating, setCreating] = useState(false)

  return (
    <div>
      <PageHeader
        title="Dãy trọ"
        description="Mỗi dãy có bảng giá điện nước riêng. Bấm vào dãy để xem sơ đồ phòng theo tầng."
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
            Thêm dãy trọ
          </Button>
        }
      />

      {error ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : loading && !data ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-80" />
          ))}
        </div>
      ) : !data?.items.length ? (
        <EmptyState
          icon={<Building2 />}
          title="Chưa có dãy trọ nào"
          description="Thêm dãy trọ đầu tiên, sau đó thêm phòng và tạo hợp đồng cho người thuê."
          action={<Button onClick={() => setCreating(true)}>Thêm dãy trọ</Button>}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {data.items.map((p) => {
            const total = p.roomCount ?? 0
            return (
              <Link
                key={p._id}
                to={`/quan-ly/day-tro/${p._id}`}
                className="group flex flex-col overflow-hidden rounded-card border border-line bg-surface transition-[border-color,box-shadow] hover:border-line-strong hover:shadow-[0_14px_36px_-18px_rgb(20_33_61/0.4)]"
              >
                <div className="relative aspect-[16/9] bg-sunken">
                  {p.coverImage ? (
                    <img src={assetUrl(p.coverImage)} alt="" className="size-full object-cover" />
                  ) : (
                    <div className="flex size-full items-center justify-center text-muted">
                      <Building2 className="size-10" />
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-10">
                    <h2 className="font-sans text-lg font-bold text-white">{p.name}</h2>
                    <p className="flex items-center gap-1 text-[13px] text-white/80">
                      <MapPin className="size-3.5" /> {p.district}
                    </p>
                  </div>
                </div>
                <div className="flex flex-1 flex-col gap-4 p-4">
                  <div>
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="font-semibold">
                        {p.occupiedCount}/{total} phòng có người
                      </span>
                      {Boolean(p.vacantCount) && <span className="font-semibold text-ok">{p.vacantCount} trống</span>}
                    </div>
                    <div className="mt-2 flex h-2 gap-[2px] overflow-hidden rounded-full bg-sunken" aria-hidden="true">
                      <span className="bg-plate" style={{ width: `${total ? ((p.occupiedCount ?? 0) / total) * 100 : 0}%` }} />
                      <span className="bg-ok" style={{ width: `${total ? ((p.vacantCount ?? 0) / total) * 100 : 0}%` }} />
                      <span className="bg-wait" style={{ width: `${total ? ((p.maintenanceCount ?? 0) / total) * 100 : 0}%` }} />
                    </div>
                  </div>
                  <dl className="mt-auto grid grid-cols-3 gap-2 border-t border-line pt-3 text-[13px]">
                    <div>
                      <dt className="text-muted">Điện</dt>
                      <dd className="flex items-center gap-1 font-semibold">
                        {p.electricMode === 'tiered' ? (
                          <>
                            <Zap className="size-3.5 text-volt" /> EVN
                          </>
                        ) : (
                          `${formatNumber(p.electricPrice)}đ`
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Nước</dt>
                      <dd className="font-semibold tnum">{formatNumber(p.waterPrice)}đ</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Dịch vụ</dt>
                      <dd className="font-semibold tnum">{formatVND(p.serviceFee)}</dd>
                    </div>
                  </dl>
                </div>
              </Link>
            )
          })}
        </div>
      )}

      {creating && (
        <PropertyFormModal
          open
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false)
            refetch()
          }}
        />
      )}
    </div>
  )
}

export default PropertiesPage
//PropertiesPage