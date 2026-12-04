import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn } from './cn'
import { IconButton } from './Button'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: ReactNode
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
  side?: boolean
}

const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }

export const Modal = ({ open, onClose, title, description, children, footer, size = 'md', side = false }: ModalProps) => {
  const ref = useRef<HTMLDialogElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      document.body.style.overflow = 'hidden'
    }
    if (!open && dialog.open) dialog.close()
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const handleCancel = (event: Event) => {
      event.preventDefault()
      onCloseRef.current()
    }
    dialog.addEventListener('cancel', handleCancel)
    return () => dialog.removeEventListener('cancel', handleCancel)
  }, [])

  if (!open) return null

  return (
    <dialog
      ref={ref}
      onClick={(event) => {
        if (event.target === ref.current) onClose()
      }}
      className={cn(
        'm-0 max-h-none max-w-none bg-transparent p-0 text-ink backdrop:bg-night/55 backdrop:backdrop-blur-[2px]',
        side ? 'ml-auto h-dvh w-full sm:w-[560px]' : 'h-dvh w-full',
      )}
      aria-labelledby="modal-title"
    >
      <div className={cn('flex h-full w-full', side ? '' : 'items-end justify-center sm:items-center sm:p-6')}>
        <div
          className={cn(
            'flex w-full flex-col bg-surface shadow-[0_24px_60px_-12px_rgb(10_20_45/0.45)]',
            side
              ? 'h-full animate-[drawer-in_.28s_cubic-bezier(.2,.8,.2,1)]'
              : cn('max-h-[92dvh] rounded-t-sheet sm:rounded-sheet animate-[sheet-in_.22s_cubic-bezier(.2,.8,.2,1)]', widths[size]),
          )}
        >
          <header className="flex items-start gap-4 border-b border-line px-5 py-4 sm:px-6">
            <div className="min-w-0 flex-1">
              <h2 id="modal-title" className="text-xl font-bold">
                {title}
              </h2>
              {description && <p className="mt-1 text-sm text-muted">{description}</p>}
            </div>
            <IconButton label="Đóng" onClick={onClose} className="-mr-2 -mt-1">
              <X className="size-5" />
            </IconButton>
          </header>
          <div className="scrollbar-thin flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
          {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line bg-surface-2 px-5 py-3.5 sm:px-6 rounded-b-sheet">{footer}</footer>}
        </div>
      </div>
    </dialog>
  )
}
