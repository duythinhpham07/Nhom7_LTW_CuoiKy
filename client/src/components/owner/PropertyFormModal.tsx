import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { ApiError, api } from '../../lib/api'
import type { ElectricMode, Property } from '../../lib/types'
import { EVN_TIERS } from '../../lib/constants'
import { formatNumber } from '../../lib/format'
import { Modal } from '../ui/Modal'
import { Field, Input, Textarea } from '../ui/Field'
import { Button } from '../ui/Button'
import { Segmented } from '../ui/Segmented'
import { ImageUploader } from '../ui/ImageUploader'

interface Values {
  name: string
  address: string
  district: string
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
  district: p?.district ?? 'Hà Đông',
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
  if (v.district.trim().length < 2) e.district = 'Nhập quận/huyện'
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
    const body = {
      ...values,
      name: values.name.trim(),
      address: values.address.trim(),
      district: values.district.trim(),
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
      setErrors((apiError.errors as Errors) ?? {})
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
          <Input value={values.name} onChange={set('name')} onBlur={blur('name')} placeholder="Nhà trọ Mộ Lao 18" />
        </Field>
        <Field label="Địa chỉ" error={errors.address} required>
          <Input value={values.address} onChange={set('address')} onBlur={blur('address')} autoComplete="street-address" />
        </Field>
        <Field label="Quận/huyện" error={errors.district} required>
          <Input value={values.district} onChange={set('district')} onBlur={blur('district')} list="districts" />
        </Field>
        <datalist id="districts">
          {['Hà Đông', 'Thanh Xuân', 'Nam Từ Liêm', 'Cầu Giấy', 'Đống Đa', 'Hoàng Mai'].map((d) => (
            <option key={d} value={d} />
          ))}
        </datalist>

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
          <Textarea value={values.description} onChange={set('description')} placeholder="Khoảng cách tới trường, an ninh, chỗ để xe…" />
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
