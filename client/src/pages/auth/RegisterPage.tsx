import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Building2, KeyRound } from 'lucide-react'
import { homePathFor, useAuth } from '../../context/AuthContext'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useFormFields } from '../../hooks/useFormFields'
import { ApiError } from '../../lib/api'
import type { Role } from '../../lib/types'
import { AuthFrame } from '../../components/layout/AuthFrame'
import { Field, Input } from '../../components/ui/Field'
import { PasswordInput } from '../../components/ui/PasswordInput'
import { Button } from '../../components/ui/Button'
import { cn } from '../../components/ui/cn'

interface Values {
  name: string
  email: string
  phone: string
  password: string
  confirm: string
}
type Errors = Partial<Record<keyof Values, string>>

const validate = (v: Values): Errors => {
  const e: Errors = {}
  if (v.name.trim().length < 2) e.name = 'Họ tên tối thiểu 2 ký tự'
  if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) e.email = 'Email không hợp lệ'
  if (!/^0\d{9}$/.test(v.phone.replace(/[\s.-]/g, ''))) e.phone = 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0'
  if (v.password.length < 6) e.password = 'Mật khẩu tối thiểu 6 ký tự'
  if (v.confirm !== v.password) e.confirm = 'Mật khẩu nhập lại không khớp'
  return e
}

const ROLES: { value: Role; title: string; text: string; icon: typeof Building2 }[] = [
  { value: 'owner', title: 'Tôi là chủ trọ', text: 'Quản lý phòng, hợp đồng, điện nước, hóa đơn', icon: Building2 },
  { value: 'tenant', title: 'Tôi đang thuê trọ', text: 'Xem hóa đơn, gửi yêu cầu sửa chữa', icon: KeyRound },
]

const RegisterPage = () => {
  useDocumentTitle('Đăng ký')
  const { register } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [role, setRole] = useState<Role>(params.get('vai-tro') === 'nguoi-thue' ? 'tenant' : 'owner')
  const { values, field, errorOf, showErrors, validateAll } = useFormFields<Values>({ name: '', email: '', phone: '', password: '', confirm: '' }, validate)
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (validateAll().length) return
    setFormError('')
    setLoading(true)
    try {
      const user = await register({
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.replace(/[\s.-]/g, ''),
        password: values.password,
        role,
      })
      toast.success('Đã tạo tài khoản')
      navigate(homePathFor(user.role), { replace: true })
    } catch (error) {
      const apiError = error as ApiError
      if (apiError.errors) showErrors(apiError.errors as Errors)
      setFormError(apiError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthFrame title="Tạo tài khoản" description="Miễn phí cho cả chủ trọ và người thuê.">
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <fieldset>
          <legend className="mb-2 text-[13px] font-semibold text-ink-2">Bạn dùng Rentora để</legend>
          <div className="grid grid-cols-2 gap-2" role="radiogroup">
            {ROLES.map(({ value, title, text, icon: Icon }) => (
              <label
                key={value}
                className={cn(
                  'relative flex cursor-pointer flex-col gap-1 rounded-card border-2 p-3.5 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus',
                  role === value ? 'border-plate bg-plate-soft' : 'border-line hover:border-line-strong',
                )}
              >
                <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} className="sr-only" />
                <Icon className={cn('size-5', role === value ? 'text-plate' : 'text-muted')} aria-hidden="true" />
                <span className="text-sm font-bold">{title}</span>
                <span className="text-xs leading-snug text-muted">{text}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {formError && (
          <p className="rounded-field border border-debt/30 bg-debt-soft px-4 py-3 text-sm font-semibold text-debt" role="alert">
            {formError}
          </p>
        )}
        <Field label="Họ tên" error={errorOf('name')} required>
          <Input {...field('name')} autoComplete="name" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" error={errorOf('email')} required>
            <Input type="email" {...field('email')} autoComplete="email" />
          </Field>
          <Field label="Số điện thoại" error={errorOf('phone')} required>
            <Input type="tel" inputMode="tel" {...field('phone')} autoComplete="tel" />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Mật khẩu" error={errorOf('password')} hint="Tối thiểu 6 ký tự" required>
            <PasswordInput {...field('password')} autoComplete="new-password" />
          </Field>
          <Field label="Nhập lại mật khẩu" error={errorOf('confirm')} required>
            <PasswordInput {...field('confirm')} autoComplete="new-password" />
          </Field>
        </div>
        <Button type="submit" size="lg" loading={loading} block className="mt-2">
          {role === 'owner' ? 'Tạo tài khoản chủ trọ' : 'Tạo tài khoản người thuê'}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Đã có tài khoản?{' '}
        <Link to="/dang-nhap" className="font-semibold text-plate hover:underline">
          Đăng nhập
        </Link>
      </p>
    </AuthFrame>
  )
}

export default RegisterPage
