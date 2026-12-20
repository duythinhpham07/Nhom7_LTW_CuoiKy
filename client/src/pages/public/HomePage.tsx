import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { useFetch } from '../../hooks/useFetch'
import { useDebounce } from '../../hooks/useDebounce'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import type { Listing, ListingStats, Paged } from '../../lib/types'
import { formatMillion } from '../../lib/format'
import { UNIVERSITY_SHORT } from '../../lib/constants'
import { Facade } from '../../components/rooms/Facade'
import { RoomCard, RoomCardSkeleton } from '../../components/rooms/RoomCard'
import { ListingFilters, type ListingFilterValue } from '../../components/rooms/ListingFilters'
import { Pagination } from '../../components/ui/Pagination'
import { EmptyState, ErrorState } from '../../components/ui/EmptyState'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Select } from '../../components/ui/Field'
import { Skeleton } from '../../components/ui/Skeleton'

const SORTS = [
  { value: 'newest', label: 'Mới đăng' },
  { value: 'price_asc', label: 'Giá thấp trước' },
  { value: 'price_desc', label: 'Giá cao trước' },
  { value: 'area_desc', label: 'Rộng nhất trước' },
  { value: 'area_asc', label: 'Nhỏ nhất trước' },
]

const csv = (value: string | null) => (value ? value.split(',').filter(Boolean) : [])
const num = (value: string | null) => (value ? Number(value) : undefined)

export const HomePage = () => {
  useDocumentTitle('Rentora – Tìm phòng trọ Hà Nội')
  const [params, setParams] = useSearchParams()
  const [keyword, setKeyword] = useState(params.get('q') ?? '')
  const debouncedKeyword = useDebounce(keyword.trim(), 400)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const resultsRef = useRef<HTMLElement>(null)

  const filters: ListingFilterValue = useMemo(
    () => ({
      school: csv(params.get('school')),
      district: csv(params.get('district')),
      minPrice: num(params.get('minPrice')),
      maxPrice: num(params.get('maxPrice')),
      minArea: num(params.get('minArea')),
      maxArea: num(params.get('maxArea')),
      amenities: csv(params.get('amenities')),
    }),
    [params],
  )
  const sort = params.get('sort') ?? 'newest'
  const page = Number(params.get('page') ?? 1)

  const updateParams = useCallback(
    (patch: Record<string, string | number | undefined | string[]>, resetPage = true) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          Object.entries(patch).forEach(([key, value]) => {
            const text = Array.isArray(value) ? value.join(',') : value === undefined ? '' : String(value)
            if (text) next.set(key, text)
            else next.delete(key)
          })
          if (resetPage) next.delete('page')
          return next
        },
        { replace: true, preventScrollReset: true },
      )
    },
    [setParams],
  )

  const currentQ = useRef(params.get('q') ?? '')
  currentQ.current = params.get('q') ?? ''

  useEffect(() => {
    if (currentQ.current !== debouncedKeyword) updateParams({ q: debouncedKeyword })
  }, [debouncedKeyword, updateParams])

  const stats = useFetch<ListingStats>('/listings/stats')
  const [facadeId, setFacadeId] = useState<string | null>(null)
  const picked = useFetch<NonNullable<ListingStats['facade']>>(facadeId ? `/listings/facade/${facadeId}` : null)
  const query = {
    q: params.get('q') ?? undefined,
    school: params.get('school') ?? undefined,
    district: params.get('district') ?? undefined,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    minArea: filters.minArea,
    maxArea: filters.maxArea,
    amenities: params.get('amenities') ?? undefined,
    sort,
    page,
    limit: 9,
  }
  const listings = useFetch<Paged<Listing>>('/listings', query)

  const activeCount =
    filters.school.length + filters.district.length + filters.amenities.length + (filters.minPrice || filters.maxPrice ? 1 : 0) + (filters.minArea !== undefined || filters.maxArea !== undefined ? 1 : 0)

  const clearAll = () => {
    setKeyword('')
    setParams(new URLSearchParams(), { replace: true, preventScrollReset: true })
  }

  const submitSearch = (event: FormEvent) => {
    event.preventDefault()
    updateParams({ q: keyword.trim() })
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const changePage = (next: number) => {
    updateParams({ page: next }, false)
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const s = stats.data

  return (
    <>
      <section className="relative overflow-hidden bg-night text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          aria-hidden="true"
          style={{
            backgroundImage:
              'radial-gradient(1200px 500px at 80% 110%, rgb(255 190 80 / 0.16), transparent 60%), radial-gradient(800px 400px at 10% -10%, rgb(91 132 230 / 0.25), transparent 60%)',
          }}
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
          <div>
            <h1 className="text-[40px] font-bold leading-[1.02] sm:text-[56px] lg:text-[64px]" style={{ fontVariationSettings: "'wdth' 78" }}>
              Đèn sáng là phòng
              <br />
              còn trống.
            </h1>
            <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-[#c3cde6]">
              {s ? (
                <>
                  {s.vacant} phòng đang sáng đèn khắp Hà Nội, rẻ nhất {formatMillion(s.minPrice).replace(' tr', ' triệu')} một tháng.
                </>
              ) : (
                'Phòng đang sáng đèn khắp Hà Nội.'
              )}{' '}
              Tìm theo khu vực, tên đường hay trường gần đó. Giá phòng, điện bao nhiêu một số, phí dịch vụ đều ghi sẵn, xem kỹ rồi hẵng đến.
            </p>

            <form onSubmit={submitSearch} className="mt-8 flex max-w-xl flex-col gap-2 rounded-[14px] bg-white p-2 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.6)] sm:flex-row" role="search">
              <label htmlFor="hero-search" className="sr-only">
                Tìm theo khu vực, tên đường, tên nhà trọ hoặc trường gần đó
              </label>
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-[#5d6a82]" aria-hidden="true" />
                <input
                  id="hero-search"
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                  placeholder="Cầu Giấy, Tây Sơn, Bách khoa…"
                  className="h-12 w-full rounded-[10px] bg-transparent pl-11 pr-3 text-[16px] text-[#14213d] placeholder:text-[#5d6a82] focus:outline-none"
                  autoComplete="off"
                />
              </div>
              <Button type="submit" size="lg" className="sm:w-auto">
                Tìm phòng
              </Button>
            </form>

            {s && s.schools.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-[#93a1c6]">Phòng gần trường:</span>
                {s.schools.slice(0, 7).map((school) => (
                  <button
                    key={school.name}
                    type="button"
                    title={school.name}
                    aria-label={`${school.name}, ${school.count} phòng trống`}
                    onClick={() => {
                      updateParams({ school: [school.name] })
                      resultsRef.current?.scrollIntoView({ behavior: 'smooth' })
                    }}
                    className="rounded-full border border-white/20 px-3 py-1 font-medium text-white transition-colors hover:border-white/60 hover:bg-white/10"
                  >
                    {school.short} <span className="text-[#93a1c6] tnum">{school.count}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            {s?.facade ? (
              <Facade
                key={(picked.data ?? s.facade)._id}
                data={picked.data ?? s.facade}
                options={s.facadeOptions}
                onSelect={setFacadeId}
              />
            ) : stats.loading ? (
              <Skeleton className="mx-auto h-[420px] max-w-md bg-white/5" />
            ) : null}
          </div>
        </div>
      </section>

      <section ref={resultsRef} className="mx-auto max-w-7xl scroll-mt-16 px-4 py-10 sm:px-6 lg:py-14" aria-labelledby="results-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="results-title" className="text-[28px] font-bold">
              Phòng đang trống
            </h2>
            <p className="mt-1 text-sm text-muted" aria-live="polite">
              {listings.data ? `${listings.data.pagination.total} phòng phù hợp` : 'Đang tìm phòng…'}
              {params.get('q') && (
                <>
                  {' '}
                  với từ khóa <b className="text-ink">“{params.get('q')}”</b>
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" className="lg:hidden" icon={<SlidersHorizontal className="size-4" />} onClick={() => setFiltersOpen(true)}>
              Bộ lọc{activeCount > 0 && ` (${activeCount})`}
            </Button>
            <label htmlFor="sort" className="sr-only">
              Sắp xếp
            </label>
            <Select id="sort" value={sort} onChange={(event) => updateParams({ sort: event.target.value })} className="h-10 w-auto text-sm">
              {SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {activeCount > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {filters.school.map((name) => (
              <Chip
                key={name}
                label={`Gần ${UNIVERSITY_SHORT[name] ?? name}`}
                onRemove={() => updateParams({ school: filters.school.filter((v) => v !== name) })}
              />
            ))}
            {filters.district.map((d) => (
              <Chip key={d} label={d} onRemove={() => updateParams({ district: filters.district.filter((v) => v !== d) })} />
            ))}
            {(filters.minPrice || filters.maxPrice) && (
              <Chip
                label={`${filters.minPrice ? formatMillion(filters.minPrice) : '0'} – ${filters.maxPrice ? formatMillion(filters.maxPrice) : 'không giới hạn'}`}
                onRemove={() => updateParams({ minPrice: undefined, maxPrice: undefined })}
              />
            )}
            {(filters.minArea !== undefined || filters.maxArea !== undefined) && (
  <Chip
    label={
      filters.minArea !== undefined && filters.maxArea !== undefined
        ? `${filters.minArea}–${filters.maxArea} m²`
        : filters.minArea !== undefined
          ? `Từ ${filters.minArea} m²`
          : `Đến ${filters.maxArea} m²`
    }
    onRemove={() => updateParams({ minArea: undefined, maxArea: undefined })}
  />
)}
            {filters.amenities.map((a) => (
              <Chip key={a} label={a} onRemove={() => updateParams({ amenities: filters.amenities.filter((v) => v !== a) })} />
            ))}
            <button type="button" onClick={clearAll} className="px-2 text-sm font-semibold text-plate hover:underline">
              Xóa tất cả
            </button>
          </div>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-[248px_1fr]">
          <aside className="hidden lg:block" aria-label="Bộ lọc">
            <div className="sticky top-24">
              <ListingFilters value={filters} onChange={(patch) => updateParams(patch)} districts={s?.districts ?? []} schools={s?.schools ?? []} />
            </div>
          </aside>

          <div>
            {listings.error ? (
              <ErrorState message={listings.error.message} onRetry={listings.refetch} />
            ) : listings.loading && !listings.data ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }, (_, i) => (
                  <RoomCardSkeleton key={i} />
                ))}
              </div>
            ) : listings.data && listings.data.items.length === 0 ? (
              <EmptyState
                icon={<Search />}
                title="Không có phòng nào khớp bộ lọc"
                description="Thử bỏ bớt tiện ích, hoặc nới khoảng giá thêm vài trăm nghìn."
                action={
                  <Button variant="secondary" onClick={clearAll}>
                    Xóa bộ lọc
                  </Button>
                }
              />
            ) : (
              <div className={listings.loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {listings.data?.items.map((room) => (
                    <RoomCard key={room._id} room={room} />
                  ))}
                </div>
                {listings.data && <Pagination pagination={listings.data.pagination} onChange={changePage} label="phòng" />}
              </div>
            )}
          </div>
        </div>
      </section>

      <Modal
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Bộ lọc"
        footer={
          <>
            <Button variant="ghost" onClick={clearAll}>
              Xóa tất cả
            </Button>
            <Button onClick={() => setFiltersOpen(false)}>
              Xem {listings.data?.pagination.total ?? ''} phòng
            </Button>
          </>
        }
      >
        <ListingFilters value={filters} onChange={(patch) => updateParams(patch)} districts={s?.districts ?? []} schools={s?.schools ?? []} />
      </Modal>
    </>
  )
}

const Chip = ({ label, onRemove }: { label: string; onRemove: () => void }) => (
  <span className="inline-flex items-center gap-1 rounded-full bg-plate-soft py-1 pl-3 pr-1 text-[13px] font-semibold text-plate">
    {label}
    <button type="button" onClick={onRemove} className="flex size-5 items-center justify-center rounded-full hover:bg-plate/15" aria-label={`Bỏ lọc ${label}`}>
      <X className="size-3.5" />
    </button>
  </span>
)
