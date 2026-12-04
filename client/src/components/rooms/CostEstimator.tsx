import { useId, useMemo, useState, type ReactNode } from 'react'
import { Droplets, Zap, UsersRound } from 'lucide-react'
import type { Listing } from '../../lib/types'
import { calcTiered } from '../../lib/constants'
import { formatNumber, formatVND } from '../../lib/format'

interface Props {
  room: Listing
}

const Slider = ({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
  icon,
  accent,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  unit: string
  onChange: (value: number) => void
  icon: ReactNode
  accent: string
}) => {
  const id = useId()
  const percent = ((value - min) / (max - min)) * 100
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <label htmlFor={id} className="flex items-center gap-2 font-semibold text-ink-2">
          {icon}
          {label}
        </label>
        <span className="font-bold tnum">
          {value} {unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-full bg-sunken [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-ink [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-ink"
        style={{ background: `linear-gradient(90deg, ${accent} ${percent}%, var(--sunken) ${percent}%)` }}
      />
    </div>
  )
}

export const CostEstimator = ({ room }: Props) => {
  const { property } = room
  const [people, setPeople] = useState(Math.min(2, room.maxPeople))
  const [kwh, setKwh] = useState(110)
  const [m3, setM3] = useState(6)

  const breakdown = useMemo(() => {
    const electric = property.electricMode === 'tiered' ? calcTiered(kwh, people) : kwh * property.electricPrice
    const water = m3 * property.waterPrice
    const total = room.price + electric + water + property.serviceFee
    return {
      rows: [
        { label: 'Tiền phòng', value: room.price, color: 'var(--plate)' },
        { label: 'Điện', value: electric, color: 'var(--volt-glow)' },
        { label: 'Nước', value: water, color: 'var(--water)' },
        { label: 'Dịch vụ', value: property.serviceFee, color: 'var(--muted)' },
      ],
      total,
      perPerson: total / people,
    }
  }, [kwh, m3, people, property, room.price])

  return (
    <section aria-labelledby="estimate-title" className="rounded-card border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="estimate-title" className="text-xl font-bold">
          Mỗi tháng bạn trả khoảng bao nhiêu?
        </h2>
        <p className="text-xs text-muted">Kéo thanh trượt theo thói quen dùng điện nước của bạn</p>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-[1fr_1fr] md:gap-8">
        <div className="flex flex-col gap-5">
          <Slider
            label="Số người ở"
            value={people}
            min={1}
            max={room.maxPeople}
            unit="người"
            onChange={setPeople}
            icon={<UsersRound className="size-4 text-muted" />}
            accent="var(--ink-2)"
          />
          <Slider
            label="Điện dùng"
            value={kwh}
            min={20}
            max={400}
            step={5}
            unit="kWh"
            onChange={setKwh}
            icon={<Zap className="size-4 text-volt" />}
            accent="var(--volt-glow)"
          />
          <Slider
            label="Nước dùng"
            value={m3}
            min={1}
            max={20}
            unit="m³"
            onChange={setM3}
            icon={<Droplets className="size-4 text-water" />}
            accent="var(--water)"
          />
          <p className="text-xs leading-relaxed text-muted">
            {property.electricMode === 'tiered'
              ? `Điện tính theo 6 bậc giá EVN (1.984 – 3.460 đ/kWh), ${people > 4 ? 'định mức nhân đôi vì phòng trên 4 người' : 'mỗi 4 người tính 1 định mức'}.`
              : `Điện ${formatNumber(property.electricPrice)} đ/kWh.`}{' '}
            Nước {formatNumber(property.waterPrice)} đ/m³. Phòng 2 người thường dùng 90–150 kWh và 5–8 m³ mỗi tháng.
          </p>
        </div>

        <div className="rounded-[14px] bg-sunken p-5">
          <div className="flex h-3 overflow-hidden rounded-full" aria-hidden="true">
            {breakdown.rows.map((row) => (
              <span key={row.label} style={{ width: `${(row.value / breakdown.total) * 100}%`, background: row.color }} />
            ))}
          </div>
          <dl className="mt-4 flex flex-col gap-2 text-sm">
            {breakdown.rows.map((row) => (
              <div key={row.label} className="flex items-center justify-between">
                <dt className="flex items-center gap-2 text-ink-2">
                  <span className="size-2.5 rounded-sm" style={{ background: row.color }} aria-hidden="true" />
                  {row.label}
                </dt>
                <dd className="font-semibold tnum">{formatVND(row.value)}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 border-t border-line-strong pt-4">
            <p className="text-sm text-muted">Tổng ước tính mỗi tháng</p>
            <p className="display-tight text-[34px] font-bold leading-tight tnum" aria-live="polite">
              {formatVND(breakdown.total)}
            </p>
            {people > 1 && <p className="text-sm text-ink-2 tnum">Chia {people} người: {formatVND(breakdown.perPerson)}/người</p>}
          </div>
        </div>
      </div>
    </section>
  )
}
