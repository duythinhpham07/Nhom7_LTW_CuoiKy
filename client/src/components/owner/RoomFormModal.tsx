import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { ApiError, api } from '../../lib/api'
import type { Property, Room } from '../../lib/types'
import { AMENITIES } from '../../lib/constants'
import { Modal } from '../ui/Modal'
import { Field, Input, Select, Textarea } from '../ui/Field'
import { Button } from '../ui/Button'
import { ImageUploader } from '../ui/ImageUploader'
import { cn } from '../ui/cn'

interface Values {
  property: string
  code: string
  floor: string
  price: string
  area: string
  maxPeople: string
  amenities: string[]
  description: string
  images: string[]
}

type Errors = Partial<Record<keyof Values, string>>

const propertyId = (room?: Room | null) => (room ? (typeof room.property === 'string' ? room.property : room.property._id) : '')

const digits = (text: string) => text.replace(/[\s.,đ]/g, '')

const validate = (v: Values): Errors => {
  const e: Errors = {}
  if (!v.property) e.property = 'Chọn dãy trọ'
  if (!/^[A-Za-z0-9.-]{1,10}$/.test(v.code.trim())) e.code = 'Mã phòng 1–10 ký tự, chỉ gồm chữ, số, dấu chấm, gạch'
  const floor = Number(v.floor)
  if (!Number.isInteger(floor) || floor < 0 || floor > 50) e.floor = 'Tầng từ 0 đến 50'
  const price = Number(digits(v.price))
  if (!/^\d+$/.test(digits(v.price))) e.price = 'Giá thuê phải là số'
  else if (price < 100000) e.price = 'Giá thuê tối thiểu 100.000 đ'
  const area = Number(v.area.replace(',', '.'))
  if (!(area > 0 && area <= 500)) e.area = 'Diện tích từ 1 đến 500 m²'
  const people = Number(v.maxPeople)
  if (!Number.isInteger(people) || people < 1 || people > 10) e.maxPeople = 'Từ 1 đến 10 người'
  return e
}

interface Props {
  room?: Room | null
  properties: Property[]
  defaultProperty?: string
  onClose: () => void
  onSaved: (room: Room) => void
}

export const RoomFormModal = ({ room, properties, defaultProperty, onClose, onSaved }: Props) => {
  const editing = Boolean(room)
  const [values, setValues] = useState<Values>({
    property: propertyId(room) || defaultProperty || properties[0]?._id || '',
    code: room?.code ?? '',
    floor: String(room?.floor ?? 1),
    price: String(room?.price ?? ''),
    area: String(room?.area ?? ''),
    maxPeople: String(room?.maxPeople ?? 2),
    amenities: room?.amenities ?? ['Vệ sinh khép kín', 'Nóng lạnh', 'Wifi'],
    description: room?.description ?? '',
    images: room?.images ?? [],
  })
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const set = (key: keyof Values) => (event: { target: { value: string } }) => setValues((prev) => ({ ...prev, [key]: event.target.value }))
  const blur = (key: keyof Values) => () => setErrors((prev) => ({ ...prev, [key]: validate(values)[key] }))

  const toggleAmenity = (amenity: string) =>
    setValues((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity) ? prev.amenities.filter((a) => a !== amenity) : [...prev.amenities, amenity],
    }))

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length) return
    setSaving(true)
    const body = {
      property: values.property,
      code: values.code.trim().toUpperCase(),
      floor: Number(values.floor),
      price: Number(digits(values.price)),
      area: Number(values.area.replace(',', '.')),
      maxPeople: Number(values.maxPeople),
      amenities: values.amenities,
      description: values.description.trim(),
      images: values.images,
    }
    try {
      const { room: saved } = editing
        ? await api.put<{ room: Room }>(`/rooms/${room!._id}`, body)
        : await api.post<{ room: Room }>('/rooms', body)
      toast.success(editing ? `Đã lưu phòng ${saved.code}` : `Đã thêm phòng ${saved.code}`)
      onSaved(saved)
    } catch (error) {
      const apiError = error as ApiError
      setErrors((apiError.errors as Errors) ?? (apiError.status === 409 ? { code: apiError.message } : {}))
      toast.error(apiError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={editing ? `Sửa phòng ${room!.code}` : 'Thêm phòng'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Hủy
          </Button>
          <Button type="submit" form="room-form" loading={saving} disabled={uploading}>
            {editing ? 'Lưu thay đổi' : 'Thêm phòng'}
          </Button>
        </>
      }
    >
      <form id="room-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-6">
        <Field label="Dãy trọ" error={errors.property} required className="sm:col-span-3">
          <Select value={values.property} onChange={set('property')} disabled={editing && room?.status === 'occupied'}>
            {properties.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Mã phòng" error={errors.code} required className="sm:col-span-2">
          <Input value={values.code} onChange={set('code')} onBlur={blur('code')} placeholder="P201" className="uppercase" />
        </Field>
        <Field label="Tầng" error={errors.floor} className="sm:col-span-1">
          <Input type="number" min={0} max={50} value={values.floor} onChange={set('floor')} onBlur={blur('floor')} />
        </Field>
        <Field label="Giá thuê" error={errors.price} required className="sm:col-span-2">
          <Input inputMode="numeric" value={values.price} onChange={set('price')} onBlur={blur('price')} suffix="đ/th" placeholder="2800000" />
        </Field>
        <Field label="Diện tích" error={errors.area} required className="sm:col-span-2">
          <Input inputMode="decimal" value={values.area} onChange={set('area')} onBlur={blur('area')} suffix="m²" />
        </Field>
        <Field label="Ở tối đa" error={errors.maxPeople} className="sm:col-span-2">
          <Input type="number" min={1} max={10} value={values.maxPeople} onChange={set('maxPeople')} onBlur={blur('maxPeople')} suffix="người" />
        </Field>
        <fieldset className="sm:col-span-6">
          <legend className="mb-2 text-[13px] font-semibold text-ink-2">Tiện ích</legend>
          <div className="flex flex-wrap gap-1.5">
            {AMENITIES.map((amenity) => {
              const active = values.amenities.includes(amenity)
              return (
                <button
                  key={amenity}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleAmenity(amenity)}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors',
                    active ? 'border-plate bg-plate text-plate-ink' : 'border-line hover:border-line-strong',
                  )}
                >
                  {amenity}
                </button>
              )
            })}
          </div>
        </fieldset>
        <Field label="Mô tả" className="sm:col-span-6">
          <Textarea value={values.description} onChange={set('description')} placeholder="Hướng cửa sổ, nội thất có sẵn, lưu ý cho người thuê…" />
        </Field>
        <div className="sm:col-span-6">
          <p className="mb-2 text-[13px] font-semibold text-ink-2">Ảnh phòng</p>
          <ImageUploader value={values.images} onChange={(images) => setValues((prev) => ({ ...prev, images }))} onBusyChange={setUploading} label="Ảnh phòng" />
        </div>
      </form>
    </Modal>
  )
}
