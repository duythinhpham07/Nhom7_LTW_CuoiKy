import type { CSSProperties } from 'react'
import { cn } from './cn'

interface OdometerProps {
  value: number
  digits?: number
  animate?: boolean
  size?: 'sm' | 'md' | 'lg'
  label?: string
  className?: string
  delay?: number
}

const sizes = {
  sm: { cell: 'w-[15px] h-[22px] text-[13px]', gap: 'gap-px', h: 22 },
  md: { cell: 'w-5 h-7 text-[17px]', gap: 'gap-[2px]', h: 28 },
  lg: { cell: 'w-9 h-12 text-[30px] rounded-[5px]', gap: 'gap-[3px]', h: 48 },
}

export const Odometer = ({ value, digits = 5, animate = false, size = 'md', label, className, delay = 0 }: OdometerProps) => {
  const safe = Math.max(0, Math.floor(value))
  const text = String(safe).padStart(digits, '0').slice(-Math.max(digits, String(safe).length))
  const { cell, gap, h } = sizes[size]
  return (
    <span
      className={cn('inline-flex items-center rounded-md bg-dial p-[3px] shadow-[inset_0_1px_3px_rgb(0_0_0/0.6)]', gap, className)}
      role="img"
      aria-label={label ?? `Chỉ số ${safe.toLocaleString('vi-VN')}`}
    >
      {text.split('').map((digit, index) => {
        const last = index === text.length - 1
        const d = Number(digit)
        return (
          <span
            key={index}
            aria-hidden="true"
            className={cn(
              'relative overflow-hidden rounded-[3px] font-bold tnum display-tight',
              cell,
              last ? 'bg-[#c4321f] text-white' : 'bg-[linear-gradient(#2b3346,#1b2232_50%,#2b3346)] text-[#f4f1e8]',
            )}
          >
            <span
              className="absolute inset-x-0 top-0 flex flex-col items-center"
              style={
                animate
                  ? ({
                      '--to': `-${(d + 10) * h}px`,
                      animation: `dial-roll ${1.1 + index * 0.18}s cubic-bezier(.2,.7,.2,1) ${delay}ms both`,
                    } as CSSProperties)
                  : { transform: `translateY(-${d * h}px)` }
              }
            >
              {(animate ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).map((n, i) => (
                <span key={i} className="flex items-center justify-center" style={{ height: h }}>
                  {n}
                </span>
              ))}
            </span>
            <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgb(0_0_0/0.35),transparent_30%,transparent_70%,rgb(0_0_0/0.35))]" />
          </span>
        )
      })}
    </span>
  )
}
