import { Link } from 'react-router'
import { cn } from './cn'

export const Logo = ({ to = '/', className, inverted }: { to?: string; className?: string; inverted?: boolean }) => (
  <Link to={to} className={cn('inline-flex items-center gap-2.5 rounded-md', className)} aria-label="Trọ Nhà – trang chủ">
    <span className="inline-flex h-8 items-stretch rounded-[5px] bg-plate p-[2.5px] shadow-[0_1px_0_rgb(0_0_0/0.25)] dark:bg-[#2a4ea8]">
      <span className="flex items-center rounded-[3px] border-2 border-white/90 px-1.5 text-[13px] font-bold leading-none text-white display-tight">TN</span>
    </span>
    <span className={cn('text-[19px] font-bold tracking-tight display-tight', inverted ? 'text-white' : 'text-ink')}>Trọ Nhà</span>
  </Link>
)
