import clsx, { type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

const COLORS = [
  'debt', 'debt-soft', 'dial', 'focus', 'ink', 'ink-2', 'line', 'line-strong', 'muted', 'night', 'ok', 'ok-soft', 'paper',
  'plate', 'plate-hover', 'plate-ink', 'plate-soft', 'sunken', 'surface', 'surface-2', 'volt', 'volt-glow', 'volt-soft',
  'wait', 'wait-soft', 'water', 'water-soft', 'white', 'black', 'transparent', 'current',
]

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      color: COLORS,
      radius: ['plate', 'field', 'card', 'sheet'],
    },
  },
})

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))
