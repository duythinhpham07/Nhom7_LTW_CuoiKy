import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from './cn'

export const Card = ({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('rounded-card border border-line bg-surface', className)} {...rest}>
    {children}
  </div>
)

export const CardHeader = ({ title, action, description, className }: { title: ReactNode; action?: ReactNode; description?: ReactNode; className?: string }) => (
  <div className={cn('flex items-start justify-between gap-3 px-5 pt-5', className)}>
    <div>
      <h2 className="text-[17px] font-bold">{title}</h2>
      {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
    </div>
    {action}
  </div>
)
