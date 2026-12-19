import { GraduationCap } from 'lucide-react'
import type { NearSchool } from '../../lib/types'
import { formatDistance, walkMinutes } from '../../lib/format'

const travelNote = (meters: number) =>
  meters <= 1500 ? `đi bộ ${walkMinutes(meters)} phút` : `xe máy khoảng ${Math.max(3, Math.round(meters / 330))} phút`

export const NearSchools = ({ schools }: { schools: NearSchool[] }) => {
  if (!schools.length) return null
  const sorted = [...schools].sort((a, b) => a.distance - b.distance)
  const scale = Math.max(2000, sorted[sorted.length - 1].distance)

  return (
    <section aria-labelledby="schools-title">
      <h2 id="schools-title" className="text-xl font-bold">
        Trường gần phòng này
      </h2>
      <ol className="mt-4 flex flex-col gap-4">
        {sorted.map((school) => (
          <li key={school.name} className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1.5">
            <span className="row-span-2 flex size-9 items-center justify-center rounded-full bg-plate-soft text-plate" aria-hidden="true">
              <GraduationCap className="size-[18px]" />
            </span>
            <p className="min-w-0 text-[15px] font-semibold leading-snug">{school.name}</p>
            <p className="text-right text-[15px] font-bold tnum">{formatDistance(school.distance)}</p>
            <div className="h-1.5 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
              <div className="h-full rounded-full bg-plate" style={{ width: `${Math.max(4, (school.distance / scale) * 100)}%` }} />
            </div>
            <p className="text-right text-[13px] text-muted">{travelNote(school.distance)}</p>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-[13px] text-muted">Khoảng cách theo đường đi từ cổng nhà trọ tới cổng chính của trường, do chủ trọ cung cấp.</p>
    </section>
  )
}
