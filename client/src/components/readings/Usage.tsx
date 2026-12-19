import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { formatNumber } from '../../lib/format'
import { cn } from '../ui/cn'

export const Usage = ({ used, previous, unit }: { used: number | null; previous: number | null; unit: string }) => {
  if (used === null) return <span className="text-muted">–</span>
  const diff = previous ? (used - previous) / previous : 0
  const big = previous !== null && Math.abs(diff) >= 0.3
  return (
    <span className="inline-flex flex-col items-end leading-tight">
      <span className="font-bold tnum">
        {formatNumber(used)} <span className="text-xs font-medium text-muted">{unit}</span>
      </span>
      {previous !== null && (
        <span
          className={cn('inline-flex items-center gap-0.5 whitespace-nowrap text-[11px] font-semibold tnum', big ? 'text-wait' : 'text-muted')}
          title={`Tháng trước dùng ${formatNumber(previous)} ${unit}`}
        >
          {diff >= 0 ? <ArrowUpRight className="size-3" aria-hidden="true" /> : <ArrowDownRight className="size-3" aria-hidden="true" />}
          <span className="sr-only">{diff >= 0 ? 'Tăng' : 'Giảm'}</span>
          {Math.abs(Math.round(diff * 100))}%<span className="sr-only"> so với tháng trước</span>
        </span>
      )}
    </span>
  )
}
