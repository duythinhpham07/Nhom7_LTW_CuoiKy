import { cn } from './cn'

export const Spinner = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={cn('animate-spin', className)} aria-hidden="true">
    <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
    <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
)

export const PageSpinner = ({ label = 'Đang tải' }: { label?: string }) => (
  <div className="flex min-h-[40vh] items-center justify-center gap-3 text-muted" role="status">
    <Spinner className="size-5" />
    <span className="text-sm">{label}…</span>
  </div>
)
