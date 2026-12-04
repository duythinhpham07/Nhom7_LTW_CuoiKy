import { useState, type FormEvent } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { ApiError, api } from '../../lib/api'
import { toInputDate } from '../../lib/format'
import { Field, Input, Textarea } from '../ui/Field'
import { Button } from '../ui/Button'

interface Values {
  name: string
  phone: string
  visitDate: string
  message: string
}

type Errors = Partial<Record<keyof Values, string>>

const validate = (values: Values): Errors => {
  const errors: Errors = {}
  if (values.name.trim().length < 2) errors.name = 'Nhập họ tên (ít nhất 2 ký tự)'
  const phone = values.phone.replace(/[\s.-]/g, '')
  if (!/^0\d{9}$/.test(phone)) errors.phone = 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0'
  if (values.visitDate && values.visitDate < toInputDate(new Date())) errors.visitDate = 'Chọn ngày từ hôm nay trở đi'
  if (values.message.length > 1000) errors.message = 'Lời nhắn tối đa 1000 ký tự'
  return errors
}

export const ContactForm = ({ roomId, roomCode }: { roomId: string; roomCode: string }) => {
  const [values, setValues] = useState<Values>({ name: '', phone: '', visitDate: '', message: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [touched, setTouched] = useState<Partial<Record<keyof Values, boolean>>>({})
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

  const set = (key: keyof Values) => (event: { target: { value: string } }) => {
    const next = { ...values, [key]: event.target.value }
    setValues(next)
    if (touched[key]) setErrors((prev) => ({ ...prev, [key]: validate(next)[key] }))
  }

  const blur = (key: keyof Values) => () => {
    setTouched((prev) => ({ ...prev, [key]: true }))
    setErrors((prev) => ({ ...prev, [key]: validate(values)[key] }))
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const found = validate(values)
    setErrors(found)
    setTouched({ name: true, phone: true, visitDate: true, message: true })
    if (Object.keys(found).length) {
      const first = Object.keys(found)[0]
      document.getElementById(`lead-${first}`)?.focus()
      return
    }
    setSubmitting(true)
    try {
      await api.post('/leads', {
        room: roomId,
        name: values.name.trim(),
        phone: values.phone.replace(/[\s.-]/g, ''),
        message: values.message.trim(),
        ...(values.visitDate && { visitDate: values.visitDate }),
      })
      setSent(true)
    } catch (error) {
      const apiError = error as ApiError
      if (apiError.errors) setErrors(apiError.errors as Errors)
      toast.error(apiError.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center py-6 text-center" role="status">
        <CheckCircle2 className="size-10 text-ok" />
        <p className="mt-3 text-lg font-bold">Đã gửi cho chủ trọ</p>
        <p className="mt-1 text-sm text-muted">
          Chủ trọ sẽ gọi lại số {values.phone} để hẹn bạn xem phòng {roomCode}
          {values.visitDate && ` vào ngày ${new Date(values.visitDate).toLocaleDateString('vi-VN')}`}.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3.5">
      <Field label="Họ tên" error={touched.name ? errors.name : undefined} required>
        <Input id="lead-name" value={values.name} onChange={set('name')} onBlur={blur('name')} autoComplete="name" />
      </Field>
      <Field label="Số điện thoại" error={touched.phone ? errors.phone : undefined} required>
        <Input id="lead-phone" type="tel" inputMode="tel" value={values.phone} onChange={set('phone')} onBlur={blur('phone')} autoComplete="tel" placeholder="09xx xxx xxx" />
      </Field>
      <Field label="Ngày muốn xem phòng" error={touched.visitDate ? errors.visitDate : undefined}>
        <Input id="lead-visitDate" type="date" min={toInputDate(new Date())} value={values.visitDate} onChange={set('visitDate')} onBlur={blur('visitDate')} />
      </Field>
      <Field label="Lời nhắn" error={touched.message ? errors.message : undefined}>
        <Textarea id="lead-message" value={values.message} onChange={set('message')} onBlur={blur('message')} className="min-h-20" placeholder="Bạn ở mấy người, muốn chuyển vào khi nào…" />
      </Field>
      <Button type="submit" size="lg" loading={submitting} block>
        Gửi thông tin cho chủ trọ
      </Button>
      <p className="text-center text-xs text-muted">Chỉ chủ trọ của phòng này xem được số điện thoại của bạn.</p>
    </form>
  )
}
