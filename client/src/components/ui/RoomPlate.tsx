import { cn } from './cn'

type PlateSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

const sizes: Record<PlateSize, string> = {
  xs: 'h-5 min-w-9 px-1 text-[10px] p-[1.5px] rounded-[3px]',
  sm: 'h-7 min-w-12 px-1 text-[12px] p-[2px] rounded-[4px]',
  md: 'h-9 min-w-15 px-1 text-[15px] p-[2.5px] rounded-plate',
  lg: 'h-14 min-w-22 px-1.5 text-[24px] p-[3px] rounded-[7px]',
  xl: 'h-20 min-w-32 px-2 text-[36px] p-[4px] rounded-[9px]',
}

interface RoomPlateProps {
  code: string
  size?: PlateSize
  muted?: boolean
  className?: string
  title?: string
}

export const RoomPlate = ({ code, size = 'md', muted, className, title }: RoomPlateProps) => (
  <span
    className={cn(
      'inline-flex shrink-0 items-stretch justify-center bg-plate leading-none text-plate-ink shadow-[0_1px_0_rgb(0_0_0/0.25),inset_0_1px_0_rgb(255_255_255/0.18)] dark:bg-[#2a4ea8] dark:text-white',
      muted && 'bg-muted dark:bg-line-strong',
      sizes[size],
      className,
    )}
    title={title ?? `Phòng ${code}`}
  >
    <span
      className={cn(
        'flex w-full items-center justify-center border-white/90 font-bold tracking-[0.02em] display-tight',
        size === 'xs' ? 'rounded-[2px] border' : size === 'sm' ? 'rounded-[3px] border-[1.5px]' : 'rounded-[4px] border-2',
        size === 'xl' && 'border-[3px] rounded-[6px]',
      )}
    >
      {code}
    </span>
  </span>
)
