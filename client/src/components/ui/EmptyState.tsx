import type { ReactNode } from 'react'
import { cn } from './cn'

interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description?: ReactNode
  action?: ReactNode
  className?: string
}

export const EmptyState = ({ icon, title, description, action, className }: EmptyStateProps) => (
  <div className={cn('flex flex-col items-center justify-center rounded-card border border-dashed border-line-strong px-6 py-12 text-center', className)}>
    {icon && <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-sunken text-muted [&>svg]:size-6">{icon}</div>}
    <h3 className="text-lg font-bold">{title}</h3>
    {description && <p className="mt-1.5 max-w-sm text-sm text-muted">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
)

export const ErrorState = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
  <div className="flex flex-col items-center gap-3 rounded-card border border-debt/30 bg-debt-soft px-6 py-10 text-center" role="alert">
    <p className="font-semibold text-debt">{message}</p>
    {onRetry && (
      <button type="button" onClick={onRetry} className="text-sm font-semibold text-ink underline underline-offset-4">
        Thử lại
      </button>
    )}
  </div>
)
