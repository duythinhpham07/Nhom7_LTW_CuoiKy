import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Search, UsersRound } from 'lucide-react'
import { useFetch } from '../../hooks/useFetch'
import { useDebounce } from '../../hooks/useDebounce'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import type { Paged, TenantOption } from '../../lib/types'
import { PageHeader } from '../../components/ui/PageHeader'
import { Avatar } from '../../components/ui/Avatar'
import { RoomPlate } from '../../components/ui/RoomPlate'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState, ErrorState } from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/ui/Skeleton'
import { cn } from '../../components/ui/cn'
import { Segmented } from '../../components/ui/Segmented'
import { Pagination } from '../../components/ui/Pagination'

type TenantList = Paged<TenantOption> & {
  summary: { total: number; living: number }
}

const TenantsPage = () => {
  useDocumentTitle('Người thuê')
  const [params, setParams] = useSearchParams()
  const q = params.get('q')?.trim() ?? ''
  const [keyword, setKeyword] = useState(q)
  const [previousQuery, setPreviousQuery] = useState(q)
  const debouncedKeyword = useDebounce(keyword.trim(), 300)
  const status = params.get('living')
  const living = status === 'yes' || status === 'no' ? status : ''
  const page = Math.max(1, Number.parseInt(params.get('trang') ?? '1', 10) || 1)
  const { data, loading, error, refetch } = useFetch<TenantList>('/tenants', { q, living, page, limit: 10 })

  if (previousQuery !== q) {
    setPreviousQuery(q)
    if (debouncedKeyword !== q) setKeyword(q)
  }

  useEffect(() => {
    if (debouncedKeyword === q || debouncedKeyword !== keyword.trim()) return
    const next = new URLSearchParams(params)
    if (debouncedKeyword) next.set('q', debouncedKeyword)
    else next.delete('q')
    next.delete('trang')
    setParams(next, { replace: true, preventScrollReset: true })
  }, [debouncedKeyword, keyword, q, params, setParams])

  const update = (key: 'living' | 'trang', value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'trang') next.delete('trang')
    setParams(next, { preventScrollReset: true })
  }

  return (
    <div>
      <PageHeader
        title="Người thuê"
        description={data ? `${data.summary.total} người, ${data.summary.living} người đang ở` : 'Người đã ký hợp đồng hoặc do bạn tạo tài khoản.'}
        actions={<ButtonLink to="/quan-ly/hop-dong/moi">Tạo hợp đồng mới</ButtonLink>}
      />
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
        <Segmented
          label="Lọc người thuê theo tình trạng ở"
          value={living}
          onChange={(value) => update('living', value)}
          options={[
            { value: '', label: 'Tất cả' },
            { value: 'yes', label: 'Đang ở' },
            { value: 'no', label: 'Chưa có phòng' },
          ]}
        />
        <div className="relative flex-1 md:max-w-md">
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
        <EmptyState icon={<UsersRound />} title="Không tìm thấy người thuê" description="Thử đổi bộ lọc hoặc từ khóa tìm kiếm." />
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
      {data && !error && data.items.length > 0 && (
        <Pagination
          pagination={data.pagination}
          label="người thuê"
          onChange={(value) => update('trang', String(value))}
        />
      )}
    </div>
  )
}

export default TenantsPage
