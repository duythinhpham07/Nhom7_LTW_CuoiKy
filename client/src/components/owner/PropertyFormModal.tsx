import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { ApiError, api } from '../../lib/api'
import type { ElectricMode, Property } from '../../lib/types'
import { EVN_TIERS, HANOI_DISTRICTS, UNIVERSITIES } from '../../lib/constants'
import { formatNumber } from '../../lib/format'
import { Modal } from '../ui/Modal'
import { Field, Input, Select, Textarea } from '../ui/Field'
import { Button, IconButton } from '../ui/Button'
import { Segmented } from '../ui/Segmented'
import { ImageUploader } from '../ui/ImageUploader'
import { GraduationCap, Plus, X } from 'lucide-react'

interface Values {
  name: string
  address: string
  district: string
  schools: { name: string; distance: string }[]
  description: string
  coverImage: string
  electricMode: ElectricMode
  electricPrice: string
  waterPrice: string
  serviceFee: string
  paymentDay: string
  bankInfo: string
}

type Errors = Partial<Record<keyof Values, string>>

const toValues = (p?: Property | null): Values => ({
  name: p?.name ?? '',
  address: p?.address ?? '',
  district: p?.district ?? '',
  schools: (p?.nearSchools ?? []).map((s) => ({ name: s.name, distance: String(s.distance) })),
  description: p?.description ?? '',
  coverImage: p?.coverImage ?? '',
  electricMode: p?.electricMode ?? 'flat',
  electricPrice: String(p?.electricPrice ?? 3800),
  waterPrice: String(p?.waterPrice ?? 25000),
  serviceFee: String(p?.serviceFee ?? 100000),
  paymentDay: String(p?.paymentDay ?? 5),
  bankInfo: p?.bankInfo ?? '',
})

const digits = (text: string) => text.replace(/[\s.,đ]/g, '')

const validate = (v: Values): Errors => {
  const e: Errors = {}
  if (v.name.trim().length < 2) e.name = 'Tên dãy trọ tối thiểu 2 ký tự'
  if (v.address.trim().length < 5) e.address = 'Nhập địa chỉ đầy đủ'
  if (!v.district) e.district = 'Chọn khu vực'
  const names = v.schools.map((s) => s.name)
  const meters = (text: string) => (/^\d+$/.test(digits(text)) ? Number(digits(text)) : NaN)
  if (v.schools.some((s) => !s.name)) e.schools = 'Chọn trường cho từng dòng hoặc xóa dòng trống'
  else if (new Set(names).size !== names.length) e.schools = 'Mỗi trường chỉ chọn một lần'
  else if (v.schools.some((s) => !(meters(s.distance) >= 50 && meters(s.distance) <= 20000))) e.schools = 'Khoảng cách tính bằng mét, từ 50 đến 20.000'
  const money = (key: 'electricPrice' | 'waterPrice' | 'serviceFee', label: string, max: number) => {
    const text = digits(v[key])
    if (!/^\d+$/.test(text)) e[key] = `${label} phải là số nguyên`
    else if (Number(text) > max) e[key] = `${label} tối đa ${formatNumber(max)} đ`
  }
  if (v.electricMode === 'flat') money('electricPrice', 'Giá điện', 10000)
  money('waterPrice', 'Giá nước', 200000)
  money('serviceFee', 'Phí dịch vụ', 5000000)
  const day = Number(v.paymentDay)
  if (!Number.isInteger(day) || day < 1 || day > 28) e.paymentDay = 'Chọn ngày từ 1 đến 28'
  return e
}

interface Props {
  open: boolean
  property?: Property | null
  onClose: () => void
  onSaved: (property: Property) => void
}

export const PropertyFormModal = ({ open, property, onClose, onSaved }: Props) => {
  const [values, setValues] = useState<Values>(() => toValues(property))
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const editing = Boolean(property)

  const set = (key: keyof Values) => (event: { target: { value: string } }) => setValues((prev) => ({ ...prev, [key]: event.target.value }))
  const blur = (key: keyof Values) => () => setErrors((prev) => ({ ...prev, [key]: validate(values)[key] }))

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length) return
    setSaving(true)
    const { schools, ...rest } = values
    const body = {
      ...rest,
      name: values.name.trim(),
      address: values.address.trim(),
      district: values.district,
      nearSchools: schools.map((s) => ({ name: s.name, distance: Number(digits(s.distance)) })),
      electricPrice: Number(digits(values.electricPrice)) || 0,
      waterPrice: Number(digits(values.waterPrice)),
      serviceFee: Number(digits(values.serviceFee)),
      paymentDay: Number(values.paymentDay),
    }
    try {
      const { property: saved } = editing
        ? await api.put<{ property: Property }>(`/properties/${property!._id}`, body)
        : await api.post<{ property: Property }>('/properties', body)
      toast.success(editing ? 'Đã lưu dãy trọ' : `Đã tạo ${saved.name}`)
      onSaved(saved)
    } catch (error) {
      const apiError = error as ApiError
      const fromServer = (apiError.errors ?? {}) as Record<string, string>
      const schoolError = Object.entries(fromServer).find(([key]) => key.startsWith('nearSchools'))?.[1]
      setErrors({ ...(fromServer as Errors), ...(schoolError && { schools: schoolError }) })
      toast.error(apiError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={editing ? `Sửa ${property!.name}` : 'Thêm dãy trọ'}
      description="Giá điện nước áp dụng cho các hóa đơn phát hành sau khi lưu."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Hủy
          </Button>
          <Button type="submit" form="property-form" loading={saving} disabled={uploading}>
            {editing ? 'Lưu thay đổi' : 'Tạo dãy trọ'}
          </Button>
        </>
      }
    >
      <form id="property-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Tên dãy trọ" error={errors.name} required className="sm:col-span-2">
          <Input value={values.name} onChange={set('name')} onBlur={blur('name')} placeholder="Nhà trọ Xuân Thủy 165" />
        </Field>
        <Field label="Địa chỉ" error={errors.address} required>
          <Input value={values.address} onChange={set('address')} onBlur={blur('address')} autoComplete="street-address" />
        </Field>
        <Field label="Khu vực" error={errors.district} required>
          <Select value={values.district} onChange={set('district')} onBlur={blur('district')}>
            <option value="" disabled>
              Chọn khu vực
            </option>
            {HANOI_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
        </Field>

        <fieldset className="rounded-card border border-line p-4 sm:col-span-2" aria-describedby="schools-hint">
          <legend className="px-1 text-sm font-bold">Trường đại học gần đây</legend>
          <p id="schools-hint" className="mb-3 text-[13px] text-muted">
            Người thuê lọc được phòng theo trường gần đó. Chọn tối đa 3 trường, khoảng cách tính theo đường đi từ cổng nhà trọ.
          </p>
          {values.schools.length > 0 && (
            <ul className="mb-3 flex flex-col gap-2">
              {values.schools.map((row, index) => {
                const update = (patch: Partial<typeof row>) =>
                  setValues((prev) => ({ ...prev, schools: prev.schools.map((s, i) => (i === index ? { ...s, ...patch } : s)) }))
                const taken = new Set(values.schools.filter((_, i) => i !== index).map((s) => s.name))
                return (
                  <li key={index} className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[1fr_150px_auto]">
                    <Select
                      aria-label={`Trường thứ ${index + 1}`}
                      value={row.name}
                      onChange={(event) => update({ name: event.target.value })}
                      className="col-span-2 sm:col-span-1"
                    >
                      <option value="" disabled>
                        Chọn trường
                      </option>
                      {HANOI_DISTRICTS.map((district) => {
                        const list = UNIVERSITIES.filter((u) => u.district === district)
                        return list.length ? (
                          <optgroup key={district} label={district}>
                            {list.map((u) => (
                              <option key={u.name} value={u.name} disabled={taken.has(u.name)}>
                                {u.name}
                              </option>
                            ))}
                          </optgroup>
                        ) : null
                      })}
                    </Select>
                    <Input
                      aria-label={`Khoảng cách tới trường thứ ${index + 1}`}
                      inputMode="numeric"
                      value={row.distance}
                      onChange={(event) => update({ distance: event.target.value })}
                      onBlur={blur('schools')}
                      suffix="mét"
                      placeholder="500"
                    />
                    <IconButton
                      label={`Bỏ trường thứ ${index + 1}`}
                      className="h-11"
                      onClick={() => setValues((prev) => ({ ...prev, schools: prev.schools.filter((_, i) => i !== index) }))}
                    >
                      <X className="size-4" />
                    </IconButton>
                  </li>
                )
              })}
            </ul>
          )}
          {errors.schools && (
            <p className="mb-3 text-[13px] font-medium text-debt" role="alert">
              {errors.schools}
            </p>
          )}
          {values.schools.length < 3 && (
            <Button
              variant="secondary"
              size="sm"
              icon={values.schools.length ? <Plus className="size-4" /> : <GraduationCap className="size-4" />}
              onClick={() => setValues((prev) => ({ ...prev, schools: [...prev.schools, { name: '', distance: '' }] }))}
            >
              {values.schools.length ? 'Thêm trường' : 'Thêm trường gần đây'}
            </Button>
          )}
        </fieldset>

        <fieldset className="rounded-card border border-line p-4 sm:col-span-2">
          <legend className="px-1 text-sm font-bold">Giá điện nước</legend>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-ink-2">Cách tính tiền điện</span>
            <Segmented<ElectricMode>
              label="Cách tính tiền điện"
              value={values.electricMode}
              onChange={(mode) => setValues((prev) => ({ ...prev, electricMode: mode }))}
              options={[
                { value: 'flat', label: 'Giá cố định' },
                { value: 'tiered', label: 'Bậc thang EVN' },
              ]}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {values.electricMode === 'flat' ? (
              <Field label="Giá điện" error={errors.electricPrice} required>
                <Input inputMode="numeric" value={values.electricPrice} onChange={set('electricPrice')} onBlur={blur('electricPrice')} suffix="đ/kWh" />
              </Field>
            ) : (
              <div className="rounded-xl bg-sunken p-3 text-xs leading-relaxed text-ink-2">
                {EVN_TIERS.map((t) => (
                  <p key={t.label} className="flex justify-between tnum">
                    <span>
                      {t.label} ({t.range})
                    </span>
                    <span className="font-semibold">{formatNumber(t.unitPrice)}</span>
                  </p>
                ))}
              </div>
            )}
            <Field label="Giá nước" error={errors.waterPrice} required>
              <Input inputMode="numeric" value={values.waterPrice} onChange={set('waterPrice')} onBlur={blur('waterPrice')} suffix="đ/m³" />
            </Field>
            <Field label="Phí dịch vụ" error={errors.serviceFee} hint="Rác, wifi, vệ sinh chung">
              <Input inputMode="numeric" value={values.serviceFee} onChange={set('serviceFee')} onBlur={blur('serviceFee')} suffix="đ/th" />
            </Field>
          </div>
        </fieldset>

        <Field label="Hạn đóng tiền hằng tháng" error={errors.paymentDay} hint="Ngày của tháng sau kỳ hóa đơn">
          <Input type="number" min={1} max={28} value={values.paymentDay} onChange={set('paymentDay')} onBlur={blur('paymentDay')} suffix="hằng tháng" />
        </Field>
        <Field label="Thông tin chuyển khoản" hint="Hiện trên hóa đơn và email nhắc">
          <Input value={values.bankInfo} onChange={set('bankInfo')} placeholder="Vietcombank 0011... – NGUYEN VAN A" />
        </Field>
        <Field label="Giới thiệu" className="sm:col-span-2">
          <Textarea value={values.description} onChange={set('description')} placeholder="An ninh, chỗ để xe, giờ giấc, chủ nhà ở cùng hay không…" />
        </Field>
        <div className="sm:col-span-2">
          <p className="mb-2 text-[13px] font-semibold text-ink-2">Ảnh mặt tiền</p>
          <ImageUploader
            value={values.coverImage ? [values.coverImage] : []}
            onChange={(urls) => setValues((prev) => ({ ...prev, coverImage: urls[0] ?? '' }))}
            max={1}
            label="Ảnh mặt tiền"
            onBusyChange={setUploading}
          />
        </div>
      </form>
    </Modal>
  )
}
