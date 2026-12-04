import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { FileSignature, Plus, Search } from 'lucide-react'
import { useFetch } from '../../hooks/useFetch'
import { useDebounce } from '../../hooks/useDebounce'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import type { Contract, Paged } from '../../lib/types'
import { formatDate, formatVND, relativeDays } from '../../lib/format'
import { PageHeader } from '../../components/ui/PageHeader'
import { RoomPlate } from '../../components/ui/RoomPlate'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/Button'
import { Segmented } from '../../components/ui/Segmented'
import { Pagination } from '../../components/ui/Pagination'
import { EmptyState, ErrorState } from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/ui/Skeleton'
import { cn } from '../../components/ui/cn'

const DAY = 86400000

const termProgress = (c: Contract) => {
  const start = new Date(c.startDate).getTime()
  const end = new Date(c.endDate).getTime()
  return Math.min(1, Math.max(0, (Date.now() - start) / (end - start)))
}

const ContractsPage = () => {
  useDocumentTitle('Hợp đồng')
  const [params, setParams] = useSearchParams()
  const status = (params.get('trang-thai') ?? 'active') as 'active' | 'ended' | ''
  const page = Number(params.get('trang') ?? 1)
  const [keyword, setKeyword] = useState('')
  const q = useDebounce(keyword.trim(), 300)
  const { data, loading, error, refetch } = useFetch<Paged<Contract>>('/contracts', { status, q, page, limit: 10 })

  const update = (patch: Record<string, string>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        Object.entries(patch).forEach(([k, v]) => next.set(k, v))
        if (!('trang' in patch)) next.delete('trang')
        return next
      },
      { replace: true },
    )

  return (
    <div>
      <PageHeader
        title="Hợp đồng"
        description="Mỗi phòng chỉ có một hợp đồng đang hiệu lực. Kết thúc hợp đồng thì phòng tự chuyển về Trống."
        actions={
          <ButtonLink to="/quan-ly/hop-dong/moi" icon={<Plus className="size-4" />}>
            Tạo hợp đồng
          </ButtonLink>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Segmented
          label="Lọc hợp đồng"
          value={status}
          onChange={(v) => update({ 'trang-thai': v })}
          options={[
            { value: 'active' as const, label: 'Đang hiệu lực' },
            { value: 'ended' as const, label: 'Đã kết thúc' },
            { value: '' as const, label: 'Tất cả' },
          ]}
        />
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <label htmlFor="contract-search" className="sr-only">
            Tìm hợp đồng
          </label>
          <input
            id="contract-search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Mã hợp đồng, mã phòng, tên hoặc số điện thoại người thuê"
            className="h-10 w-full rounded-field border border-line-strong bg-surface pl-9 pr-3 text-sm focus:border-plate focus:outline-none focus:ring-3 focus:ring-plate/20"
          />
        </div>
      </div>

      {error ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : loading && !data ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : !data?.items.length ? (
        <EmptyState
          icon={<FileSignature />}
          title="Không có hợp đồng nào"
          description="Chọn một phòng trống và người thuê để tạo hợp đồng đầu tiên."
          action={<ButtonLink to="/quan-ly/hop-dong/moi">Tạo hợp đồng</ButtonLink>}
        />
      ) : (
        <ul className={cn('flex flex-col gap-2', loading && 'opacity-60')}>
          {data.items.map((c) => {
            const daysLeft = Math.ceil((new Date(c.endDate).getTime() - Date.now()) / DAY)
            const ending = c.status === 'active' && daysLeft <= 30
            const progress = termProgress(c)
            return (
              <li key={c._id}>
                <Link
                  to={`/quan-ly/hop-dong/${c._id}`}
                  className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 rounded-card border border-line bg-surface p-4 transition-colors hover:border-line-strong md:grid-cols-[auto_1.3fr_1.4fr_9rem_7.5rem]"
                >
                  <RoomPlate code={c.room.code} muted={c.status === 'ended'} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{c.tenant.name}</p>
                    <p className="truncate text-xs text-muted">
                      {c.code}, {c.property.name}
                    </p>
                  </div>
                  <div className="col-span-2 md:col-span-1">
                    <div className="flex justify-between text-xs text-muted tnum">
                      <span>{formatDate(c.startDate)}</span>
                      <span className={cn(ending && 'font-semibold text-wait')}>
                        {c.status === 'ended' ? `Kết thúc ${formatDate(c.endedAt)}` : ending ? `Hết hạn ${relativeDays(c.endDate)}` : formatDate(c.endDate)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
                      <span
                        className={cn('block h-full rounded-full', c.status === 'ended' ? 'bg-muted/40' : ending ? 'bg-wait' : 'bg-plate')}
                        style={{ width: `${(c.status === 'ended' ? 1 : progress) * 100}%` }}
                      />
                    </div>
                  </div>
                  <p className="text-right font-bold tnum md:min-w-28">
                    {formatVND(c.rent)}
                    <span className="block text-xs font-medium text-muted">mỗi tháng</span>
                  </p>
                  <div className="justify-self-end">
                    {c.status === 'active' ? <Badge tone={ending ? 'wait' : 'plate'}>{ending ? 'Sắp hết hạn' : 'Hiệu lực'}</Badge> : <Badge>Đã kết thúc</Badge>}
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      {data && <Pagination pagination={data.pagination} onChange={(p) => update({ trang: String(p) })} label="hợp đồng" />}
    </div>
  )
}

export default ContractsPage
