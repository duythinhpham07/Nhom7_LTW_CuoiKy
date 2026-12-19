import { useMemo, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Check, Search, UserPlus } from 'lucide-react'
import { useFetch } from '../../hooks/useFetch'
import { ApiError, api } from '../../lib/api'
import type { TenantOption, User } from '../../lib/types'
import { Button } from '../ui/Button'
import { Field, Input } from '../ui/Field'
import { Segmented } from '../ui/Segmented'
import { Avatar } from '../ui/Avatar'
import { cn } from '../ui/cn'

export type TenantPick = Pick<User, '_id' | 'name' | 'phone' | 'email'>

interface Props {
  roomCode: string
  selected: TenantPick | null
  onSelect: (tenant: TenantPick) => void
  onBack: () => void
  onNext: () => void
}

const emptyTenant = { name: '', phone: '', email: '', idNumber: '', hometown: '' }

export const TenantPicker = ({ roomCode, selected, onSelect, onBack, onNext }: Props) => {
  const [mode, setMode] = useState<'existing' | 'new'>('existing')
  const [lookup, setLookup] = useState('')
  const [lookupError, setLookupError] = useState('')
  const [lookingUp, setLookingUp] = useState(false)
  const [newTenant, setNewTenant] = useState(emptyTenant)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [creating, setCreating] = useState(false)

  const tenants = useFetch<{ items: TenantOption[] }>('/tenants')
  const freeTenants = useMemo(() => (tenants.data?.items ?? []).filter((t) => !t.activeContract), [tenants.data])

  const findTenant = async () => {
    const keyword = lookup.trim()
    if (!keyword) return setLookupError('Nhập email hoặc số điện thoại')
    setLookingUp(true)
    setLookupError('')
    try {
      const { tenant } = await api.get<{ tenant: TenantPick }>('/tenants/lookup', { keyword })
      onSelect(tenant)
    } catch (error) {
      setLookupError((error as Error).message)
    } finally {
      setLookingUp(false)
    }
  }

  const createTenant = async (event: FormEvent) => {
    event.preventDefault()
    const found: Record<string, string> = {}
    if (newTenant.name.trim().length < 2) found.name = 'Nhập họ tên'
    if (!/^0\d{9}$/.test(newTenant.phone.trim())) found.phone = 'Số điện thoại gồm 10 số, bắt đầu bằng 0'
    if (!/^\S+@\S+\.\S+$/.test(newTenant.email.trim())) found.email = 'Email không hợp lệ'
    setErrors(found)
    if (Object.keys(found).length) return
    setCreating(true)
    try {
      const { tenant } = await api.post<{ tenant: TenantPick }>('/tenants', newTenant)
      onSelect(tenant)
      tenants.refetch()
      toast.success(`Đã tạo tài khoản cho ${tenant.name}`, { description: 'Mật khẩu mặc định 123456, người thuê nên đổi sau khi đăng nhập.' })
      onNext()
    } catch (error) {
      const apiError = error as ApiError
      setErrors((apiError.errors as Record<string, string>) ?? {})
      toast.error(apiError.message)
    } finally {
      setCreating(false)
    }
  }

  const setField = (key: keyof typeof emptyTenant) => (event: { target: { value: string } }) =>
    setNewTenant({ ...newTenant, [key]: event.target.value })

  return (
    <section aria-labelledby="step-tenant">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="step-tenant" className="text-lg font-bold">
          Ai sẽ thuê phòng {roomCode}?
        </h2>
        <Segmented
          label="Cách chọn người thuê"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'existing', label: 'Đã có tài khoản' },
            { value: 'new', label: 'Tạo tài khoản mới' },
          ]}
        />
      </div>

      {mode === 'existing' ? (
        <div className="flex flex-col gap-5">
          <div className="rounded-card border border-line bg-surface p-4">
            <label htmlFor="tenant-lookup" className="text-[13px] font-semibold text-ink-2">
              Tìm theo email hoặc số điện thoại
            </label>
            <div className="mt-1.5 flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input
                  id="tenant-lookup"
                  value={lookup}
                  onChange={(e) => setLookup(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      findTenant()
                    }
                  }}
                  aria-invalid={Boolean(lookupError) || undefined}
                  aria-describedby={lookupError ? 'lookup-error' : undefined}
                  placeholder="0912345678 hoặc ten@email.com"
                  className="h-11 w-full rounded-field border border-line-strong bg-surface pl-9 pr-3 text-[15px] focus:border-plate focus:outline-none focus:ring-3 focus:ring-plate/20"
                />
              </div>
              <Button variant="secondary" onClick={findTenant} loading={lookingUp}>
                Tìm
              </Button>
            </div>
            {lookupError && (
              <p id="lookup-error" role="alert" className="mt-1.5 text-[13px] font-medium text-debt">
                {lookupError}
              </p>
            )}
          </div>

          {freeTenants.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-semibold text-muted">Người thuê cũ chưa có phòng</p>
              <div role="radiogroup" aria-label="Người thuê chưa có phòng" className="grid gap-2 sm:grid-cols-2">
                {freeTenants.map((t) => {
                  const active = selected?._id === t._id
                  return (
                    <button
                      key={t._id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onSelect(t)}
                      className={cn(
                        'flex items-center gap-3 rounded-card border-2 bg-surface p-3 text-left transition-colors',
                        active ? 'border-plate bg-plate-soft/50' : 'border-line hover:border-line-strong',
                      )}
                    >
                      <Avatar name={t.name} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{t.name}</span>
                        <span className="text-xs text-muted">{t.phone}</span>
                      </span>
                      {active && <Check className="size-5 text-plate" />}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="flex justify-between">
            <Button variant="ghost" onClick={onBack}>
              Quay lại
            </Button>
            <Button onClick={onNext} disabled={!selected}>
              Tiếp: điều khoản
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={createTenant} noValidate className="rounded-card border border-line bg-surface p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Họ tên" error={errors.name} required className="sm:col-span-2">
              <Input value={newTenant.name} onChange={setField('name')} autoComplete="off" />
            </Field>
            <Field label="Số điện thoại" error={errors.phone} required>
              <Input inputMode="tel" value={newTenant.phone} onChange={setField('phone')} />
            </Field>
            <Field label="Email" error={errors.email} required hint="Dùng để đăng nhập và nhận email nhắc tiền">
              <Input type="email" value={newTenant.email} onChange={setField('email')} />
            </Field>
            <Field label="Số CCCD">
              <Input inputMode="numeric" value={newTenant.idNumber} onChange={setField('idNumber')} />
            </Field>
            <Field label="Quê quán">
              <Input value={newTenant.hometown} onChange={setField('hometown')} />
            </Field>
          </div>
          <p className="mt-4 rounded-xl bg-sunken px-4 py-3 text-sm text-ink-2">
            Tài khoản được tạo với mật khẩu <b>123456</b>. Người thuê dùng email trên để đăng nhập xem hóa đơn và gửi yêu cầu sửa chữa.
          </p>
          <div className="mt-5 flex justify-between">
            <Button variant="ghost" onClick={onBack}>
              Quay lại
            </Button>
            <Button type="submit" icon={<UserPlus className="size-4" />} loading={creating}>
              Tạo và chọn người này
            </Button>
          </div>
        </form>
      )}
    </section>
  )
}
