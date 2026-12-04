import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { homePathFor, useAuth } from '../../context/AuthContext'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { ApiError } from '../../lib/api'
import { AuthFrame } from '../../components/layout/AuthFrame'
import { Field, Input } from '../../components/ui/Field'
import { PasswordInput } from '../../components/ui/PasswordInput'
import { Button } from '../../components/ui/Button'

const DEMO = [
  { label: 'Chủ trọ', email: 'chutro@rentora.vn' },
  { label: 'Người thuê', email: 'nguoithue@rentora.vn' },
]

const LoginPage = () => {
  useDocumentTitle('Đăng nhập')
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({})
  const [loading, setLoading] = useState(false)

  const submit = async (event: FormEvent, override?: { email: string; password: string }) => {
    event.preventDefault()
    const creds = override ?? { email: email.trim(), password }
    const found: typeof errors = {}
    if (!/^\S+@\S+\.\S+$/.test(creds.email)) found.email = 'Nhập email hợp lệ, ví dụ ten@gmail.com'
    if (!creds.password) found.password = 'Nhập mật khẩu'
    setErrors(found)
    if (Object.keys(found).length) return
    setLoading(true)
    try {
      const user = await login(creds.email, creds.password)
      toast.success(`Chào ${user.name}`)
      const target = from && from.startsWith(homePathFor(user.role)) ? from : homePathFor(user.role)
      navigate(target, { replace: true })
    } catch (error) {
      const apiError = error as ApiError
      setErrors({ ...(apiError.errors as typeof errors), form: apiError.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthFrame title="Đăng nhập" description="Dùng email đã đăng ký. Người thuê do chủ trọ tạo tài khoản thì mật khẩu mặc định là 123456.">
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        {errors.form && (
          <p className="rounded-field border border-debt/30 bg-debt-soft px-4 py-3 text-sm font-semibold text-debt" role="alert">
            {errors.form}
          </p>
        )}
        <Field label="Email" error={errors.email}>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoFocus />
        </Field>
        <Field label="Mật khẩu" error={errors.password}>
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </Field>
        <Button type="submit" size="lg" loading={loading} block>
          Đăng nhập
        </Button>
      </form>

      <div className="mt-8 rounded-card border border-dashed border-line-strong p-4">
        <p className="text-sm font-semibold">Tài khoản dùng thử</p>
        <p className="mt-0.5 text-xs text-muted">Mật khẩu đều là 123456</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {DEMO.map((demo) => (
            <Button
              key={demo.email}
              variant="secondary"
              size="sm"
              disabled={loading}
              onClick={(event) => {
                setEmail(demo.email)
                setPassword('123456')
                void submit(event, { email: demo.email, password: '123456' })
              }}
            >
              Vào với vai {demo.label.toLowerCase()}
            </Button>
          ))}
        </div>
      </div>

      <p className="mt-6 text-center text-sm text-muted">
        Chưa có tài khoản?{' '}
        <Link to="/dang-ky" className="font-semibold text-plate hover:underline">
          Đăng ký
        </Link>
      </p>
    </AuthFrame>
  )
}

export default LoginPage
