import { useState, type FormEvent } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { useFormFields } from '../../hooks/useFormFields'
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
  const { values, field, errorOf, showErrors, validateAll } = useFormFields<Values>({ name: '', phone: '', visitDate: '', message: '' }, validate)
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const invalid = validateAll()
    if (invalid.length) {
      document.getElementById(`lead-${String(invalid[0])}`)?.focus()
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
      if (apiError.errors) showErrors(apiError.errors as Errors)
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
      <Field label="Họ tên" error={errorOf('name')} required>
        <Input id="lead-name" {...field('name')} autoComplete="name" />
      </Field>
      <Field label="Số điện thoại" error={errorOf('phone')} required>
        <Input id="lead-phone" type="tel" inputMode="tel" {...field('phone')} autoComplete="tel" placeholder="09xx xxx xxx" />
      </Field>
      <Field label="Ngày muốn xem phòng" error={errorOf('visitDate')}>
        <Input id="lead-visitDate" type="date" min={toInputDate(new Date())} {...field('visitDate')} />
      </Field>
      <Field label="Lời nhắn" error={errorOf('message')}>
        <Textarea id="lead-message" {...field('message')} className="min-h-20" placeholder="Bạn ở mấy người, muốn chuyển vào khi nào…" />
      </Field>
      <Button type="submit" size="lg" loading={submitting} block>
        Gửi thông tin cho chủ trọ
      </Button>
      <p className="text-center text-xs text-muted">Chỉ chủ trọ của phòng này xem được số điện thoại của bạn.</p>
    </form>
  )
}
