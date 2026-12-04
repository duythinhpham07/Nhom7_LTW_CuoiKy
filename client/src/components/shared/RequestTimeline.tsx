import type { MaintenanceRequest } from '../../lib/types'
import { REQUEST_STATUS } from '../../lib/constants'
import { formatDateTime } from '../../lib/format'
import { cn } from '../ui/cn'

const dotTone = { new: 'bg-debt', in_progress: 'bg-wait', done: 'bg-ok' }

export const RequestTimeline = ({ history }: { history: MaintenanceRequest['history'] }) => (
  <ol className="relative flex flex-col gap-4 pl-5 before:absolute before:left-[5px] before:top-1.5 before:bottom-1.5 before:w-px before:bg-line-strong">
    {history.map((item, i) => (
      <li key={`${item.status}-${i}`} className="relative">
        <span className={cn('absolute -left-5 top-1 size-[11px] rounded-full ring-3 ring-surface', dotTone[item.status])} aria-hidden="true" />
        <p className="text-sm font-semibold">
          {REQUEST_STATUS[item.status].label}
          <span className="ml-2 text-xs font-normal text-muted tnum">{formatDateTime(item.at)}</span>
        </p>
        {item.note && <p className="mt-0.5 text-sm text-ink-2">{item.note}</p>}
        {typeof item.by === 'object' && item.by && <p className="text-xs text-muted">{item.by.name}</p>}
      </li>
    ))}
  </ol>
)
