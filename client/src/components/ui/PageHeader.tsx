import type { ReactNode } from 'react'
import { cn } from './cn'

interface PageHeaderProps {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  back?: ReactNode
  className?: string
}

export const PageHeader = ({ title, description, actions, back, className }: PageHeaderProps) => (
  <header className={cn('mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
    <div className="min-w-0">
      {back && <div className="mb-2">{back}</div>}
      <h1 className="text-[28px] font-bold sm:text-[32px]">{title}</h1>
      {description && <p className="mt-1.5 max-w-2xl text-[15px] text-muted">{description}</p>}
    </div>
    {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
  </header>
)
