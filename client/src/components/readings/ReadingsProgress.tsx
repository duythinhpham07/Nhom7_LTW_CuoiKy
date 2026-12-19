import { Droplets, Zap } from 'lucide-react'
import { formatNumber, formatPeriod } from '../../lib/format'

interface Summary {
  total: number
  filled: number
  saved: number
  invoiced: number
  kwh: number
  m3: number
}

export const ReadingsProgress = ({ period, summary }: { period: string; summary: Summary }) => (
  <div className="mb-5 grid gap-3 sm:grid-cols-4">
    <div className="rounded-card border border-line bg-surface p-4 sm:col-span-2">
      <div className="flex items-baseline justify-between">
        <p className="text-sm font-semibold text-muted">Tiến độ tháng {formatPeriod(period)}</p>
        <p className="text-sm font-bold tnum">
          {summary.filled}/{summary.total} phòng
        </p>
      </div>
      <div className="mt-2.5 flex h-2.5 gap-[2px] overflow-hidden rounded-full bg-sunken">
        <span className="bg-ok" style={{ width: `${summary.total ? (summary.invoiced / summary.total) * 100 : 0}%` }} />
        <span className="bg-plate" style={{ width: `${summary.total ? ((summary.saved - summary.invoiced) / summary.total) * 100 : 0}%` }} />
        <span className="bg-plate/35" style={{ width: `${summary.total ? (Math.max(0, summary.filled - summary.saved) / summary.total) * 100 : 0}%` }} />
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-ok" />Có hóa đơn {summary.invoiced}</span>
        <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-plate" />Đã lưu {summary.saved - summary.invoiced}</span>
        <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-plate/35" />Đang nhập {Math.max(0, summary.filled - summary.saved)}</span>
      </div>
    </div>
    <div className="flex items-center gap-3 rounded-card border border-line bg-surface p-4">
      <span className="flex size-10 items-center justify-center rounded-xl bg-volt-soft text-volt">
        <Zap className="size-5" />
      </span>
      <div>
        <p className="text-xs font-semibold text-muted">Tổng điện</p>
        <p className="text-xl font-bold tnum">{formatNumber(summary.kwh)} kWh</p>
      </div>
    </div>
    <div className="flex items-center gap-3 rounded-card border border-line bg-surface p-4">
      <span className="flex size-10 items-center justify-center rounded-xl bg-water-soft text-water">
        <Droplets className="size-5" />
      </span>
      <div>
        <p className="text-xs font-semibold text-muted">Tổng nước</p>
        <p className="text-xl font-bold tnum">{formatNumber(summary.m3)} m³</p>
      </div>
    </div>
  </div>
)
