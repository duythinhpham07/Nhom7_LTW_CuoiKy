import { useEffect, type RefObject } from 'react'

export const useOnClickOutside = (ref: RefObject<HTMLElement | null>, handler: () => void, active = true) => {
  useEffect(() => {
    if (!active) return
    const listener = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) handler()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handler()
    }
    document.addEventListener('pointerdown', listener)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', listener)
      document.removeEventListener('keydown', onKey)
    }
  }, [ref, handler, active])
}
