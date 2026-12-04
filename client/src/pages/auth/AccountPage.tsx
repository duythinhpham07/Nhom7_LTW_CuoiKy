import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { useAuth } from '../../context/AuthContext'
import { useTheme, type ThemeMode } from '../../context/ThemeContext'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { ApiError, api } from '../../lib/api'
import type { User } from '../../lib/types'
import { PageHeader } from '../../components/ui/PageHeader'
import { Card } from '../../components/ui/Card'
import { Field, Input } from '../../components/ui/Field'
import { PasswordInput } from '../../components/ui/PasswordInput'
import { Button } from '../../components/ui/Button'
import { Avatar } from '../../components/ui/Avatar'
import { Segmented } from '../../components/ui/Segmented'

type Errors = Record<string, string | undefined>

const AccountPage = () => {
  useDocumentTitle('Tài khoản')
  const { user, updateUser } = useAuth()
  const { mode, setMode } = useTheme()
  const [profile, setProfile] = useState({ name: user?.name ?? '', phone: user?.phone ?? '', hometown: user?.hometown ?? '' })
  const [profileErrors, setProfileErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [pwErrors, setPwErrors] = useState<Errors>({})
  const [changing, setChanging] = useState(false)

  if (!user) return null

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault()
    const errors: Errors = {}
    if (profile.name.trim().length < 2) errors.name = 'Họ tên tối thiểu 2 ký tự'
    if (!/^0\d{9}$/.test(profile.phone.trim())) errors.phone = 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0'
    setProfileErrors(errors)
    if (Object.keys(errors).length) return
    setSaving(true)
    try {
      const { user: updated } = await api.patch<{ user: User }>('/auth/me', {
        name: profile.name.trim(),
        phone: profile.phone.trim(),
        hometown: profile.hometown.trim(),
      })
      updateUser(updated)
      toast.success('Đã lưu thông tin')
    } catch (error) {
      const apiError = error as ApiError
      setProfileErrors((apiError.errors as Errors) ?? {})
      toast.error(apiError.message)
    } finally {
      setSaving(false)
    }
  }

  const changePassword = async (event: FormEvent) => {
    event.preventDefault()
    const errors: Errors = {}
    if (!pw.currentPassword) errors.currentPassword = 'Nhập mật khẩu hiện tại'
    if (pw.newPassword.length < 6) errors.newPassword = 'Mật khẩu mới tối thiểu 6 ký tự'
    if (pw.confirm !== pw.newPassword) errors.confirm = 'Nhập lại chưa khớp'
    setPwErrors(errors)
    if (Object.keys(errors).length) return
    setChanging(true)
    try {
      await api.patch('/auth/me/password', { currentPassword: pw.currentPassword, newPassword: pw.newPassword })
      setPw({ currentPassword: '', newPassword: '', confirm: '' })
      toast.success('Đã đổi mật khẩu')
    } catch (error) {
      const apiError = error as ApiError
      setPwErrors((apiError.errors as Errors) ?? {})
      toast.error(apiError.message)
    } finally {
      setChanging(false)
    }
  }

  return (
    <div className="max-w-3xl">
      <PageHeader title="Tài khoản" description="Thông tin liên hệ hiển thị cho chủ trọ hoặc người thuê của bạn." />
      <div className="flex flex-col gap-6">
        <Card className="p-5 sm:p-6">
          <div className="mb-6 flex items-center gap-4">
            <Avatar name={user.name} size="lg" />
            <div>
              <p className="text-lg font-bold">{user.name}</p>
              <p className="text-sm text-muted">
                {user.email} – {user.role === 'owner' ? 'Chủ trọ' : 'Người thuê'}
              </p>
            </div>
          </div>
          <form onSubmit={saveProfile} noValidate className="grid gap-4 sm:grid-cols-2">
            <Field label="Họ tên" error={profileErrors.name} required>
              <Input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} autoComplete="name" />
            </Field>
            <Field label="Số điện thoại" error={profileErrors.phone} required>
              <Input type="tel" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} autoComplete="tel" />
            </Field>
            <Field label="Quê quán" className="sm:col-span-2">
              <Input value={profile.hometown} onChange={(e) => setProfile({ ...profile, hometown: e.target.value })} />
            </Field>
            <div className="sm:col-span-2">
              <Button type="submit" loading={saving}>
                Lưu thông tin
              </Button>
            </div>
          </form>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="text-lg font-bold">Đổi mật khẩu</h2>
          <form onSubmit={changePassword} noValidate className="mt-4 grid gap-4 sm:grid-cols-3">
            <Field label="Mật khẩu hiện tại" error={pwErrors.currentPassword}>
              <PasswordInput value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} autoComplete="current-password" />
            </Field>
            <Field label="Mật khẩu mới" error={pwErrors.newPassword}>
              <PasswordInput value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} autoComplete="new-password" />
            </Field>
            <Field label="Nhập lại" error={pwErrors.confirm}>
              <PasswordInput value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} autoComplete="new-password" />
            </Field>
            <div className="sm:col-span-3">
              <Button type="submit" variant="secondary" loading={changing}>
                Đổi mật khẩu
              </Button>
            </div>
          </form>
        </Card>

        <Card className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-bold">Giao diện</h2>
            <p className="text-sm text-muted">Chọn theo máy sẽ tự đổi sáng tối theo cài đặt hệ điều hành.</p>
          </div>
          <Segmented<ThemeMode>
            label="Chế độ giao diện"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'light', label: 'Sáng' },
              { value: 'dark', label: 'Tối' },
              { value: 'system', label: 'Theo máy' },
            ]}
          />
        </Card>
      </div>
    </div>
  )
}

export default AccountPage
