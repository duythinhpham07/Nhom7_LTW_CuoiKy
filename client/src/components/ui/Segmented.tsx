import { cn } from './cn'

interface SegmentedProps<T extends string> {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string; count?: number }[]
  label: string
  className?: string
}

export const Segmented = <T extends string>({ value, onChange, options, label, className }: SegmentedProps<T>) => (
  <div role="radiogroup" aria-label={label} className={cn('relative inline-flex rounded-field bg-sunken p-1 gap-0.5 overflow-x-auto scrollbar-thin max-w-full', className)}>
    {options.map((option) => {
      const active = option.value === value
      return (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={active}
          onClick={() => onChange(option.value)}
          className={cn(
            'flex h-8 items-center gap-1.5 whitespace-nowrap rounded-[7px] px-3 text-[13px] font-semibold transition-colors',
            active ? 'bg-surface text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_1px_var(--line)]' : 'text-muted hover:text-ink',
          )}
        >
          {option.label}
          {option.count !== undefined && (
            <span className={cn('rounded-full px-1.5 text-[11px] tnum', active ? 'bg-plate-soft text-plate' : 'bg-line text-muted')}>{option.count}</span>
          )}
        </button>
      )
    })}
  </div>
)
