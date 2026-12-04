import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cn } from './cn'
import { Spinner } from './Spinner'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'ink'
type Size = 'sm' | 'md' | 'lg'

const base =
  'inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap rounded-field transition-[background-color,border-color,color,box-shadow,transform] duration-150 active:translate-y-px disabled:opacity-55 disabled:pointer-events-none select-none'

const variants: Record<Variant, string> = {
  primary: 'bg-plate text-plate-ink hover:bg-plate-hover shadow-[inset_0_-2px_0_rgb(0_0_0/0.18)]',
  secondary: 'bg-surface text-ink border border-line-strong hover:border-ink-2 hover:bg-surface-2',
  ghost: 'text-ink-2 hover:bg-sunken hover:text-ink',
  danger: 'bg-debt text-white hover:brightness-110 shadow-[inset_0_-2px_0_rgb(0_0_0/0.18)]',
  ink: 'bg-ink text-paper hover:opacity-90',
}

const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-[13px]',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-5 text-[15px]',
}

interface CommonProps {
  variant?: Variant
  size?: Size
  icon?: ReactNode
  iconRight?: ReactNode
  loading?: boolean
  block?: boolean
}

export const buttonClass = ({ variant = 'primary', size = 'md', block }: CommonProps & { className?: string }) =>
  cn(base, variants[variant], sizes[size], block && 'w-full')

type ButtonProps = CommonProps & ButtonHTMLAttributes<HTMLButtonElement>

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', icon, iconRight, loading, block, className, children, disabled, type = 'button', ...rest }, ref) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonClass({ variant, size, block }), className)}
      {...rest}
    >
      {loading ? <Spinner className="size-4" /> : icon}
      {children}
      {iconRight}
    </button>
  ),
)
Button.displayName = 'Button'

type ButtonLinkProps = CommonProps & LinkProps

export const ButtonLink = ({ variant = 'primary', size = 'md', icon, iconRight, block, className, children, ...rest }: ButtonLinkProps) => (
  <Link className={cn(buttonClass({ variant, size, block }), className)} {...rest}>
    {icon}
    {children}
    {iconRight}
  </Link>
)

export const IconButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { label: string; size?: 'sm' | 'md' }>(
  ({ label, size = 'md', className, children, type = 'button', ...rest }, ref) => (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex items-center justify-center rounded-field text-ink-2 hover:bg-sunken hover:text-ink transition-colors disabled:opacity-50',
        size === 'sm' ? 'size-8' : 'size-10',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  ),
)
IconButton.displayName = 'IconButton'
