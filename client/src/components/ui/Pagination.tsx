import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Pagination as PaginationInfo } from '../../lib/types'
import { cn } from './cn'

const pageList = (current: number, total: number) => {
  const pages = new Set([1, total, current - 1, current, current + 1])
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b)
  const result: (number | 'gap')[] = []
  sorted.forEach((page, i) => {
    if (i > 0 && page - sorted[i - 1] > 1) result.push('gap')
    result.push(page)
  })
  return result
}

export const Pagination = ({ pagination, onChange, label = 'mục' }: { pagination: PaginationInfo; onChange: (page: number) => void; label?: string }) => {
  const { page, totalPages, total, limit } = pagination
  if (total === 0) return null
  const from = (page - 1) * limit + 1
  const to = Math.min(total, page * limit)
  return (
    <nav className="flex flex-wrap items-center justify-between gap-3 pt-4" aria-label="Phân trang">
      <p className="text-sm text-muted tnum">
        {from}–{to} trong {total} {label}
      </p>
      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="flex size-9 items-center justify-center rounded-field text-ink-2 hover:bg-sunken disabled:opacity-40"
            onClick={() => onChange(page - 1)}
            disabled={page <= 1}
            aria-label="Trang trước"
          >
            <ChevronLeft className="size-4" />
          </button>
          {pageList(page, totalPages).map((item, i) =>
            item === 'gap' ? (
              <span key={`gap-${i}`} className="px-1 text-muted">
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => onChange(item)}
                aria-current={item === page ? 'page' : undefined}
                className={cn(
                  'h-9 min-w-9 rounded-field px-2 text-sm font-semibold tnum',
                  item === page ? 'bg-ink text-paper' : 'text-ink-2 hover:bg-sunken',
                )}
              >
                {item}
              </button>
            ),
          )}
          <button
            type="button"
            className="flex size-9 items-center justify-center rounded-field text-ink-2 hover:bg-sunken disabled:opacity-40"
            onClick={() => onChange(page + 1)}
            disabled={page >= totalPages}
            aria-label="Trang sau"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      )}
    </nav>
  )
}
