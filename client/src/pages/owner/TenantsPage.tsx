import { useState } from 'react'
import { Link } from 'react-router'
import { Search, UsersRound } from 'lucide-react'
import { useFetch } from '../../hooks/useFetch'
import { useDebounce } from '../../hooks/useDebounce'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import type { TenantOption } from '../../lib/types'
import { PageHeader } from '../../components/ui/PageHeader'
import { Avatar } from '../../components/ui/Avatar'
import { RoomPlate } from '../../components/ui/RoomPlate'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState, ErrorState } from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/ui/Skeleton'
import { cn } from '../../components/ui/cn'

const TenantsPage = () => {
  useDocumentTitle('Người thuê')
  const [keyword, setKeyword] = useState('')
  const q = useDebounce(keyword.trim(), 300)
  const { data, loading, error, refetch } = useFetch<{ items: TenantOption[] }>('/tenants', { q })
  const living = data?.items.filter((t) => t.activeContract).length ?? 0

  return (
    <div>
      <PageHeader
        title="Người thuê"
        description={data ? `${data.items.length} người, ${living} người đang ở` : 'Người đã ký hợp đồng hoặc do bạn tạo tài khoản.'}
        actions={<ButtonLink to="/quan-ly/hop-dong/moi">Tạo hợp đồng mới</ButtonLink>}
      />
      <div className="relative mb-4 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <label htmlFor="tenant-search" className="sr-only">
          Tìm người thuê
        </label>
        <input
          id="tenant-search"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Tên, số điện thoại hoặc email"
          className="h-10 w-full rounded-field border border-line-strong bg-surface pl-9 pr-3 text-sm focus:border-plate focus:outline-none focus:ring-3 focus:ring-plate/20"
        />
      </div>

      {error ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : loading && !data ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : !data?.items.length ? (
        <EmptyState icon={<UsersRound />} title="Chưa có người thuê" description="Người thuê xuất hiện ở đây sau khi bạn tạo hợp đồng." />
      ) : (
        <div className={cn('overflow-hidden rounded-card border border-line bg-surface', loading && 'opacity-60')}>
          <div className="scrollbar-thin relative overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <caption className="sr-only">Danh sách người thuê</caption>
              <thead className="border-b border-line bg-surface-2 text-left text-[12.5px] text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Họ tên</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Liên lạc</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Quê quán</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Đang ở</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.items.map((t) => (
                  <tr key={t._id} className="hover:bg-surface-2">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={t.name} size="sm" />
                        <span className="font-semibold">{t.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <a href={`tel:${t.phone}`} className="block font-medium tnum hover:text-plate">
                        {t.phone}
                      </a>
                      <span className="text-xs text-muted">{t.email}</span>
                    </td>
                    <td className="px-4 py-3 text-ink-2">{t.hometown || '—'}</td>
                    <td className="px-4 py-3">
                      {t.activeContract ? (
                        <Link to={`/quan-ly/hop-dong/${t.activeContract._id}`} className="inline-flex">
                          <RoomPlate code={t.activeContract.room.code} size="xs" />
                        </Link>
                      ) : (
                        <Badge>Chưa có phòng</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default TenantsPage
