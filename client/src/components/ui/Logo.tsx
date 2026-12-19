import { useId } from 'react'
import { Link } from 'react-router'
import { cn } from './cn'

export const LogoMark = ({ className, inverted }: { className?: string; inverted?: boolean }) => {
  const glow = 'mk' + useId().replace(/[^a-zA-Z0-9_-]/g, '')
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={cn(
        'shrink-0',
        inverted
          ? '[--mk:#3563D6] [--mk-deep:#14307A] [--mk-pane:#5B7FD8]'
          : '[--mk:#1D3F8F] [--mk-deep:#0F2560] [--mk-pane:#3B5BA8] dark:[--mk:#3563D6] dark:[--mk-deep:#14307A] dark:[--mk-pane:#5B7FD8]',
        className,
      )}
    >
      <defs>
        <radialGradient id={glow} cx="50%" cy="35%" r="70%">
          <stop offset="0" stopColor="#FFF3C4" />
          <stop offset=".5" stopColor="#FFD257" />
          <stop offset="1" stopColor="#F0A92C" />
        </radialGradient>
      </defs>
      <path d="M8 29.5 29.4 9.6a3.8 3.8 0 0 1 5.2 0L56 29.5V52a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5Z" fill="var(--mk)" />
      <rect x="19" y="27" width="26" height="22" rx="3" fill="var(--mk-deep)" />
      <rect x="21.5" y="29.5" width="9.5" height="7.5" rx="1.2" fill="var(--mk-pane)" />
      <rect
        x="33"
        y="29.5"
        width="9.5"
        height="7.5"
        rx="1.2"
        fill={`url(#${glow})`}
        className="transition-[filter] duration-300 group-hover:drop-shadow-[0_0_4px_#FFD257]"
      />
      <rect x="21.5" y="39" width="9.5" height="7.5" rx="1.2" fill="var(--mk-pane)" />
      <rect x="33" y="39" width="9.5" height="7.5" rx="1.2" fill="var(--mk-pane)" />
    </svg>
  )
}

export const Logo = ({ to = '/', className, inverted }: { to?: string; className?: string; inverted?: boolean }) => (
  <Link to={to} className={cn('group inline-flex items-center gap-2 rounded-md', className)} aria-label="Rentora – trang chủ">
    <LogoMark className="size-9 transition-transform duration-300 group-hover:-translate-y-0.5" inverted={inverted} />
    <span className={cn('text-[21px] font-extrabold tracking-tight display-tight', inverted ? 'text-white' : 'text-ink')}>
      Rent<span className={inverted ? 'text-[#FFD257]' : 'text-plate dark:text-[#FFD257]'}>o</span>ra
    </span>
  </Link>
)
