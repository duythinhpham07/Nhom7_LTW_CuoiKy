import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts'
import type { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent'
import type { RevenuePoint } from '../../lib/types'
import { formatMillion, formatVND, periodLabel, shortMonth } from '../../lib/format'
import { Segmented } from '../ui/Segmented'

const SERIES = [
  { key: 'rent', label: 'Tiền phòng', color: 'var(--series-1)' },
  { key: 'electric', label: 'Điện', color: 'var(--series-2)' },
  { key: 'water', label: 'Nước', color: 'var(--series-3)' },
  { key: 'service', label: 'Dịch vụ', color: 'var(--series-4)' },
] as const

const ChartTooltip = ({ active, payload, label }: TooltipContentProps<ValueType, NameType>) => {
  if (!active || !payload?.length) return null
  const point = payload[0].payload as RevenuePoint
  const rate = point.billed ? Math.round((point.collected / point.billed) * 100) : 0
  return (
    <div className="min-w-56 rounded-xl border border-line bg-surface p-3 text-[13px] shadow-[0_12px_30px_-10px_rgb(10_20_45/0.35)]">
      <p className="mb-2 font-bold">{periodLabel(String(label))}</p>
      <dl className="flex flex-col gap-1">
        {[...SERIES].reverse().map((s) => (
          <div key={s.key} className="flex items-center justify-between gap-6">
            <dt className="flex items-center gap-2 text-ink-2">
              <span className="size-2.5 rounded-sm" style={{ background: s.color }} aria-hidden="true" />
              {s.label}
            </dt>
            <dd className="font-semibold tnum">{formatVND(point[s.key])}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-2 border-t border-line pt-2">
        <div className="flex justify-between font-bold">
          <span>Tổng phát hành</span>
          <span className="tnum">{formatVND(point.billed)}</span>
        </div>
        <div className="flex justify-between text-muted">
          <span>Đã thu</span>
          <span className="tnum">
            {formatVND(point.collected)} ({rate}%)
          </span>
        </div>
      </div>
    </div>
  )
}

export const RevenueChart = ({ data }: { data: RevenuePoint[] }) => {
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const totals = useMemo(
    () => data.reduce((acc, p) => ({ billed: acc.billed + p.billed, collected: acc.collected + p.collected }), { billed: 0, collected: 0 }),
    [data],
  )
  const best = useMemo(() => data.reduce((max, p) => (p.billed > max.billed ? p : max), data[0]), [data])

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Tổng phát hành 12 tháng</p>
          <p className="display-tight text-[32px] font-bold leading-tight tnum">{formatVND(totals.billed)}</p>
          <p className="text-sm text-muted tnum">
            Đã thu {formatVND(totals.collected)}
            {best?.billed ? `, cao nhất ${periodLabel(best.period).toLowerCase()}` : ''}
          </p>
        </div>
        <Segmented
          label="Kiểu hiển thị doanh thu"
          value={view}
          onChange={setView}
          options={[
            { value: 'chart', label: 'Biểu đồ' },
            { value: 'table', label: 'Bảng số' },
          ]}
        />
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-ink-2" aria-label="Chú thích">
        {SERIES.map((s) => (
          <li key={s.key} className="flex items-center gap-2">
            <span className="size-3 rounded-[3px]" style={{ background: s.color }} aria-hidden="true" />
            {s.label}
          </li>
        ))}
      </ul>

      {view === 'chart' ? (
        <div className="mt-4 h-[280px]" role="img" aria-label="Biểu đồ cột chồng doanh thu 12 tháng theo khoản thu">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap="28%">
              <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="0" />
              <XAxis
                dataKey="period"
                tickFormatter={shortMonth}
                tickLine={false}
                axisLine={{ stroke: 'var(--line-strong)' }}
                tick={{ fill: 'var(--muted)', fontSize: 12 }}
                interval={0}
              />
              <YAxis
                tickFormatter={(v: number) => (v === 0 ? '0' : formatMillion(v))}
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'var(--muted)', fontSize: 12 }}
                width={52}
              />
              <Tooltip content={ChartTooltip} cursor={{ fill: 'var(--sunken)', opacity: 0.7 }} />
              {SERIES.map((s, i) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  stackId="revenue"
                  fill={s.color}
                  stroke="var(--surface)"
                  strokeWidth={2}
                  radius={i === SERIES.length - 1 ? [4, 4, 0, 0] : 0}
                  isAnimationActive={false}
                  maxBarSize={36}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="scrollbar-thin mt-4 max-h-[280px] overflow-auto rounded-xl border border-line">
          <table className="w-full text-[13px]">
            <caption className="sr-only">Doanh thu theo tháng</caption>
            <thead className="sticky top-0 bg-surface-2 text-left text-muted">
              <tr>
                <th scope="col" className="px-3 py-2 font-semibold">Tháng</th>
                {SERIES.map((s) => (
                  <th key={s.key} scope="col" className="px-3 py-2 text-right font-semibold">
                    {s.label}
                  </th>
                ))}
                <th scope="col" className="px-3 py-2 text-right font-semibold">Tổng</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">Đã thu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line tnum">
              {data.map((p) => (
                <tr key={p.period}>
                  <th scope="row" className="px-3 py-2 text-left font-semibold">{periodLabel(p.period)}</th>
                  {SERIES.map((s) => (
                    <td key={s.key} className="px-3 py-2 text-right">{formatMillion(p[s.key])}</td>
                  ))}
                  <td className="px-3 py-2 text-right font-bold">{formatMillion(p.billed)}</td>
                  <td className="px-3 py-2 text-right">{formatMillion(p.collected)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
