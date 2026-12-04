import type { ReactNode } from 'react'
import { cn } from './cn'

export type Tone = 'ok' | 'plate' | 'wait' | 'debt' | 'volt' | 'water' | 'neutral'

const tones: Record<Tone, string> = {
  ok: 'bg-ok-soft text-ok',
  plate: 'bg-plate-soft text-plate',
  wait: 'bg-wait-soft text-wait',
  debt: 'bg-debt-soft text-debt',
  volt: 'bg-volt-soft text-volt',
  water: 'bg-water-soft text-water',
  neutral: 'bg-sunken text-muted',
}

const dots: Record<Tone, string> = {
  ok: 'bg-ok',
  plate: 'bg-plate',
  wait: 'bg-wait',
  debt: 'bg-debt',
  volt: 'bg-volt',
  water: 'bg-water',
  neutral: 'bg-muted',
}

export const Badge = ({ tone = 'neutral', children, dot = true, className }: { tone?: Tone; children: ReactNode; dot?: boolean; className?: string }) => (
  <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', tones[tone], className)}>
    {dot && <span className={cn('size-1.5 rounded-full', dots[tone])} aria-hidden="true" />}
    {children}
  </span>
)
