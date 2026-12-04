import { initials } from '../../lib/format'
import { cn } from './cn'

const palette = ['#1d3f8f', '#0b7490', '#7a4bb3', '#1b7f4e', '#a5491a', '#925600', '#b0305c']

const colorFor = (name: string) => palette[[...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % palette.length]

export const Avatar = ({ name, size = 'md', className }: { name: string; size?: 'sm' | 'md' | 'lg'; className?: string }) => (
  <span
    className={cn(
      'inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white',
      size === 'sm' ? 'size-7 text-[11px]' : size === 'lg' ? 'size-12 text-base' : 'size-9 text-[13px]',
      className,
    )}
    style={{ backgroundColor: colorFor(name) }}
    aria-hidden="true"
  >
    {initials(name)}
  </span>
)
