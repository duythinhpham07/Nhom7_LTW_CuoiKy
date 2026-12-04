import { Droplets, Plug, Sofa, Wifi, Wrench } from 'lucide-react'
import type { RequestCategory } from '../../lib/types'

export const CATEGORY_ICON: Record<RequestCategory, typeof Wrench> = {
  electric: Plug,
  water: Droplets,
  furniture: Sofa,
  internet: Wifi,
  other: Wrench,
}
