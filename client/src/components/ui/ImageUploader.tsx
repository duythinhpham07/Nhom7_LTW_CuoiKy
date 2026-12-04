import { useEffect, useRef, useState } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { toast } from 'sonner'
import { assetUrl, uploadImages } from '../../lib/api'
import { cn } from './cn'
import { Spinner } from './Spinner'

interface Pending {
  id: string
  preview: string
}

interface ImageUploaderProps {
  value: string[]
  onChange: (urls: string[]) => void
  max?: number
  label?: string
  onBusyChange?: (busy: boolean) => void
}

const MAX_SIZE = 3 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

export const ImageUploader = ({ value, onChange, max = 6, label = 'Ảnh', onBusyChange }: ImageUploaderProps) => {
  const inputRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Pending[]>([])
  const pendingRef = useRef<Pending[]>([])
  pendingRef.current = pending

  useEffect(() => () => pendingRef.current.forEach((p) => URL.revokeObjectURL(p.preview)), [])

  useEffect(() => {
    onBusyChange?.(pending.length > 0)
  }, [pending.length, onBusyChange])

  const handleFiles = async (list: FileList | null) => {
    if (!list?.length) return
    const room = max - value.length - pending.length
    const files = [...list].slice(0, Math.max(0, room))
    if (list.length > room) toast.warning(`Chỉ thêm được tối đa ${max} ảnh`)
    const valid = files.filter((file) => {
      if (!TYPES.includes(file.type)) {
        toast.error(`${file.name}: chỉ nhận ảnh JPG, PNG, WEBP`)
        return false
      }
      if (file.size > MAX_SIZE) {
        toast.error(`${file.name}: ảnh lớn hơn 3 MB`)
        return false
      }
      return true
    })
    if (!valid.length) return
    const items = valid.map((file) => ({ id: crypto.randomUUID(), preview: URL.createObjectURL(file) }))
    setPending((prev) => [...prev, ...items])
    try {
      const urls = await uploadImages(valid)
      onChange([...value, ...urls])
    } catch (error) {
      toast.error((error as Error).message)
    } finally {
      items.forEach((item) => URL.revokeObjectURL(item.preview))
      setPending((prev) => prev.filter((p) => !items.some((i) => i.id === p.id)))
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const remove = (url: string) => onChange(value.filter((item) => item !== url))

  return (
    <div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {value.map((url, index) => (
          <figure key={url} className="group relative aspect-[4/3] overflow-hidden rounded-[10px] bg-sunken">
            <img src={assetUrl(url)} alt={`${label} ${index + 1}`} className="size-full object-cover" />
            {index === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-ink/75 px-1.5 py-0.5 text-[10px] font-semibold text-white">Ảnh bìa</span>}
            <button
              type="button"
              onClick={() => remove(url)}
              className="absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-full bg-ink/70 text-white opacity-100 transition-opacity hover:bg-debt sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
              aria-label={`Bỏ ${label.toLowerCase()} ${index + 1}`}
            >
              <X className="size-4" />
            </button>
          </figure>
        ))}
        {pending.map((item) => (
          <figure key={item.id} className="relative aspect-[4/3] overflow-hidden rounded-[10px]">
            <img src={item.preview} alt="" className="size-full object-cover opacity-60" />
            <span className="absolute inset-0 flex items-center justify-center text-white">
              <Spinner className="size-6 drop-shadow" />
            </span>
          </figure>
        ))}
        {value.length + pending.length < max && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className={cn(
              'flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-[10px] border-2 border-dashed border-line-strong text-muted transition-colors hover:border-plate hover:text-plate',
            )}
          >
            <ImagePlus className="size-5" />
            <span className="text-xs font-semibold">Thêm ảnh</span>
          </button>
        )}
      </div>
      <p className="mt-2 text-xs text-muted">
        JPG, PNG hoặc WEBP, mỗi ảnh tối đa 3 MB, tối đa {max} ảnh. Ảnh đầu tiên là ảnh bìa.
      </p>
      <input
        ref={inputRef}
        type="file"
        accept={TYPES.join(',')}
        multiple
        hidden
        onChange={(event) => handleFiles(event.target.files)}
      />
    </div>
  )
}
