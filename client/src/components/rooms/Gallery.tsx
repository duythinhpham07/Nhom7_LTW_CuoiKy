import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react'
import { assetUrl } from '../../lib/api'
import { cn } from '../ui/cn'

export const Gallery = ({ images, alt }: { images: string[]; alt: string }) => {
  const [index, setIndex] = useState<number | null>(null)
  const count = images.length

  const go = useCallback((delta: number) => setIndex((i) => (i === null ? i : (i + delta + count) % count)), [count])

  useEffect(() => {
    if (index === null) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIndex(null)
      if (event.key === 'ArrowRight') go(1)
      if (event.key === 'ArrowLeft') go(-1)
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [index, go])

  if (!count) {
    return <div className="flex aspect-[16/9] items-center justify-center rounded-sheet bg-sunken text-muted">Chủ trọ chưa đăng ảnh</div>
  }

  return (
    <>
      <div className="relative grid h-[280px] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-sheet sm:h-[420px]">
        {images.slice(0, 4).map((image, i) => (
          <button
            key={image}
            type="button"
            onClick={() => setIndex(i)}
            className={cn(
              'relative overflow-hidden bg-sunken focus-visible:outline-offset-[-3px]',
              i === 0 ? 'col-span-4 row-span-2 sm:col-span-3' : 'hidden sm:block',
              i === 0 && count === 1 && 'sm:col-span-4',
            )}
            aria-label={`Xem ảnh ${i + 1} trên ${count}`}
          >
            <img src={assetUrl(image)} alt={`${alt}, ảnh ${i + 1}`} className="size-full object-cover transition-transform duration-500 hover:scale-[1.02]" />
          </button>
        ))}
        <button
          type="button"
          onClick={() => setIndex(0)}
          className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-field bg-white px-3 py-2 text-sm font-semibold text-[#14213d] shadow-lg"
        >
          <Images className="size-4" />
          Xem {count} ảnh
        </button>
      </div>

      {index !== null && (
        <div className="fixed inset-0 z-[70] flex animate-[fade-in_.15s] flex-col bg-[#060b17]/95" role="dialog" aria-modal="true" aria-label="Xem ảnh">
          <div className="flex items-center justify-between px-4 py-3 text-white">
            <span className="text-sm tnum">
              {index + 1} / {count}
            </span>
            <button type="button" onClick={() => setIndex(null)} className="flex size-10 items-center justify-center rounded-full hover:bg-white/10" aria-label="Đóng" autoFocus>
              <X className="size-6" />
            </button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-4 pb-6 sm:px-16">
            <img src={assetUrl(images[index])} alt={`${alt}, ảnh ${index + 1}`} className="max-h-full max-w-full rounded-lg object-contain" />
            {count > 1 && (
              <>
                <button type="button" onClick={() => go(-1)} className="absolute left-2 flex size-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:left-4" aria-label="Ảnh trước">
                  <ChevronLeft className="size-6" />
                </button>
                <button type="button" onClick={() => go(1)} className="absolute right-2 flex size-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:right-4" aria-label="Ảnh sau">
                  <ChevronRight className="size-6" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
