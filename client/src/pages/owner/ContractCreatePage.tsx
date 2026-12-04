import { useMemo, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { ArrowLeft, Check, Search, UserPlus, UserRoundCheck } from 'lucide-react'
import { useFetch } from '../../hooks/useFetch'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges'
import { ApiError, api } from '../../lib/api'
import type { Contract, Paged, Property, Room, TenantOption, User } from '../../lib/types'
import { formatDate, formatMillion, formatVND, toInputDate } from '../../lib/format'
import { RoomPlate } from '../../components/ui/RoomPlate'
import { Button } from '../../components/ui/Button'
import { Field, Input, Select, Textarea } from '../../components/ui/Field'
import { Segmented } from '../../components/ui/Segmented'
import { Avatar } from '../../components/ui/Avatar'
import { EmptyState } from '../../components/ui/EmptyState'
import { Skeleton } from '../../components/ui/Skeleton'
import { cn } from '../../components/ui/cn'

type TenantPick = Pick<User, '_id' | 'name' | 'phone' | 'email'>

interface Terms {
  startDate: string
  months: string
  endDate: string
  rent: string
  deposit: string
  occupants: string
  startElectric: string
  startWater: string
  note: string
}

type TermErrors = Partial<Record<keyof Terms, string>>

const addMonths = (date: string, months: number) => {
  const d = new Date(date)
  d.setMonth(d.getMonth() + months)
  return toInputDate(d)
}

const digits = (text: string) => text.replace(/[\s.,đ]/g, '')

const STEPS = ['Chọn phòng', 'Người thuê', 'Điều khoản']

const Stepper = ({ step }: { step: number }) => (
  <ol className="flex items-center gap-2" aria-label="Các bước tạo hợp đồng">
    {STEPS.map((label, i) => (
      <li key={label} className="flex items-center gap-2" aria-current={i === step ? 'step' : undefined}>
        <span
          className={cn(
            'flex size-7 items-center justify-center rounded-full text-[13px] font-bold tnum',
            i < step ? 'bg-ok text-white' : i === step ? 'bg-plate text-plate-ink' : 'bg-sunken text-muted',
          )}
        >
          {i < step ? <Check className="size-4" /> : i + 1}
        </span>
        <span className={cn('hidden text-sm font-semibold sm:inline', i === step ? 'text-ink' : 'text-muted')}>{label}</span>
        {i < STEPS.length - 1 && <span className="mx-1 h-px w-6 bg-line-strong sm:w-10" aria-hidden="true" />}
      </li>
    ))}
  </ol>
)

const ContractCreatePage = () => {
  useDocumentTitle('Tạo hợp đồng')
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [step, setStep] = useState(0)
  const [roomId, setRoomId] = useState(params.get('phong') ?? '')
  const [propertyFilter, setPropertyFilter] = useState('')
  const [tenant, setTenant] = useState<TenantPick | null>(null)
  const [tenantMode, setTenantMode] = useState<'existing' | 'new'>('existing')
  const [lookup, setLookup] = useState('')
  const [lookupError, setLookupError] = useState('')
  const [lookingUp, setLookingUp] = useState(false)
  const [newTenant, setNewTenant] = useState({ name: '', phone: '', email: '', idNumber: '', hometown: '' })
  const [newTenantErrors, setNewTenantErrors] = useState<Record<string, string>>({})
  const [creatingTenant, setCreatingTenant] = useState(false)
  const today = toInputDate(new Date())
  const [terms, setTerms] = useState<Terms>({
    startDate: today,
    months: '12',
    endDate: addMonths(today, 12),
    rent: '',
    deposit: '',
    occupants: '1',
    startElectric: '',
    startWater: '',
    note: '',
  })
  const [errors, setErrors] = useState<TermErrors>({})
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)

  const properties = useFetch<{ items: Property[] }>('/properties')
  const rooms = useFetch<Paged<Room>>('/rooms', { status: 'vacant', property: propertyFilter, limit: 100 })
  const tenants = useFetch<{ items: TenantOption[] }>('/tenants')
  const room = rooms.data?.items.find((r) => r._id === roomId)

  const freeTenants = useMemo(() => (tenants.data?.items ?? []).filter((t) => !t.activeContract), [tenants.data])

  useUnsavedChanges(!done && (Boolean(roomId) || Boolean(tenant)), 'Hợp đồng đang tạo dở sẽ mất. Vẫn rời trang?')

  const chooseRoom = (r: Room) => {
    setRoomId(r._id)
    setTerms((prev) => ({ ...prev, rent: String(r.price), deposit: prev.deposit || String(r.price) }))
  }

  const findTenant = async () => {
    const keyword = lookup.trim()
    if (!keyword) return setLookupError('Nhập email hoặc số điện thoại')
    setLookingUp(true)
    setLookupError('')
    try {
      const { tenant: found } = await api.get<{ tenant: TenantPick }>('/tenants/lookup', { keyword })
      setTenant(found)
    } catch (error) {
      setLookupError((error as Error).message)
    } finally {
      setLookingUp(false)
    }
  }

  const createTenant = async (event: FormEvent) => {
    event.preventDefault()
    const e: Record<string, string> = {}
    if (newTenant.name.trim().length < 2) e.name = 'Nhập họ tên'
    if (!/^0\d{9}$/.test(newTenant.phone.trim())) e.phone = 'Số điện thoại gồm 10 số, bắt đầu bằng 0'
    if (!/^\S+@\S+\.\S+$/.test(newTenant.email.trim())) e.email = 'Email không hợp lệ'
    setNewTenantErrors(e)
    if (Object.keys(e).length) return
    setCreatingTenant(true)
    try {
      const { tenant: created } = await api.post<{ tenant: TenantPick }>('/tenants', newTenant)
      setTenant(created)
      tenants.refetch()
      toast.success(`Đã tạo tài khoản cho ${created.name}`, { description: 'Mật khẩu mặc định 123456, người thuê nên đổi sau khi đăng nhập.' })
      setStep(2)
    } catch (error) {
      const apiError = error as ApiError
      setNewTenantErrors((apiError.errors as Record<string, string>) ?? {})
      toast.error(apiError.message)
    } finally {
      setCreatingTenant(false)
    }
  }

  const setTerm = (key: keyof Terms) => (event: { target: { value: string } }) => {
    const value = event.target.value
    setTerms((prev) => {
      const next = { ...prev, [key]: value }
      if ((key === 'startDate' || key === 'months') && next.months !== 'custom' && next.startDate) {
        next.endDate = addMonths(next.startDate, Number(next.months))
      }
      return next
    })
  }

  const validateTerms = (t: Terms): TermErrors => {
    const e: TermErrors = {}
    if (!t.startDate) e.startDate = 'Chọn ngày bắt đầu'
    if (!t.endDate) e.endDate = 'Chọn ngày kết thúc'
    else if (t.startDate && t.endDate <= t.startDate) e.endDate = 'Ngày kết thúc phải sau ngày bắt đầu'
    if (!/^\d+$/.test(digits(t.rent))) e.rent = 'Giá thuê phải là số'
    if (t.deposit && !/^\d+$/.test(digits(t.deposit))) e.deposit = 'Tiền cọc phải là số'
    const people = Number(t.occupants)
    if (!Number.isInteger(people) || people < 1) e.occupants = 'Ít nhất 1 người'
    else if (room && people > room.maxPeople) e.occupants = `Phòng ${room.code} ở tối đa ${room.maxPeople} người`
    if (!/^\d+$/.test(digits(t.startElectric))) e.startElectric = 'Nhập số trên công tơ điện lúc bàn giao'
    if (!/^\d+$/.test(digits(t.startWater))) e.startWater = 'Nhập số trên đồng hồ nước lúc bàn giao'
    return e
  }

  const blur = (key: keyof Terms) => () => setErrors((prev) => ({ ...prev, [key]: validateTerms(terms)[key] }))

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!room || !tenant) return
    const found = validateTerms(terms)
    setErrors(found)
    if (Object.keys(found).length) return
    setSaving(true)
    try {
      const { contract } = await api.post<{ contract: Contract }>('/contracts', {
        room: room._id,
        tenant: tenant._id,
        startDate: terms.startDate,
        endDate: terms.endDate,
        rent: Number(digits(terms.rent)),
        deposit: Number(digits(terms.deposit)) || 0,
        occupants: Number(terms.occupants),
        startElectric: Number(digits(terms.startElectric)),
        startWater: Number(digits(terms.startWater)),
        note: terms.note.trim(),
      })
      toast.success(`Đã tạo hợp đồng phòng ${room.code}`, { description: 'Phòng đã chuyển sang Đang thuê.' })
      flushSync(() => setDone(true))
      navigate(`/quan-ly/hop-dong/${contract._id}`, { replace: true })
    } catch (error) {
      const apiError = error as ApiError
      if (apiError.errors) setErrors(apiError.errors as TermErrors)
      toast.error(apiError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/quan-ly/hop-dong" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Hợp đồng
      </Link>
      <div className="mt-3 mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h1 className="text-[28px] font-bold">Tạo hợp đồng</h1>
        <Stepper step={step} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          {step === 0 && (
            <section aria-labelledby="step-room">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 id="step-room" className="text-lg font-bold">
                  Phòng nào sẽ cho thuê?
                </h2>
                <label htmlFor="create-property" className="sr-only">
                  Dãy trọ
                </label>
                <Select id="create-property" value={propertyFilter} onChange={(e) => setPropertyFilter(e.target.value)} className="h-10 w-auto text-sm">
                  <option value="">Mọi dãy trọ</option>
                  {properties.data?.items.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </div>
              {rooms.loading && !rooms.data ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  {Array.from({ length: 4 }, (_, i) => (
                    <Skeleton key={i} className="h-20" />
                  ))}
                </div>
              ) : !rooms.data?.items.length ? (
                <EmptyState title="Không còn phòng trống" description="Kết thúc một hợp đồng cũ hoặc thêm phòng mới để tạo hợp đồng." />
              ) : (
                <div role="radiogroup" aria-label="Phòng trống" className="grid gap-2 sm:grid-cols-2">
                  {rooms.data.items.map((r) => {
                    const active = r._id === roomId
                    return (
                      <button
                        key={r._id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => chooseRoom(r)}
                        className={cn(
                          'flex items-center gap-3 rounded-card border-2 bg-surface p-3.5 text-left transition-colors',
                          active ? 'border-plate bg-plate-soft/50' : 'border-line hover:border-line-strong',
                        )}
                      >
                        <RoomPlate code={r.code} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{typeof r.property === 'string' ? '' : r.property.name}</span>
                          <span className="text-xs text-muted tnum">
                            {formatMillion(r.price)}/tháng, {r.area} m², tối đa {r.maxPeople} người
                          </span>
                        </span>
                        {active && <Check className="size-5 text-plate" />}
                      </button>
                    )
                  })}
                </div>
              )}
              <div className="mt-6 flex justify-end">
                <Button
                  onClick={() => {
                    if (room && !terms.rent) chooseRoom(room)
                    setStep(1)
                  }}
                  disabled={!room}
                >
                  Tiếp: chọn người thuê
                </Button>
              </div>
            </section>
          )}

          {step === 1 && (
            <section aria-labelledby="step-tenant">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 id="step-tenant" className="text-lg font-bold">
                  Ai sẽ thuê phòng {room?.code}?
                </h2>
                <Segmented
                  label="Cách chọn người thuê"
                  value={tenantMode}
                  onChange={setTenantMode}
                  options={[
                    { value: 'existing', label: 'Đã có tài khoản' },
                    { value: 'new', label: 'Tạo tài khoản mới' },
                  ]}
                />
              </div>

              {tenantMode === 'existing' ? (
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
                          const active = tenant?._id === t._id
                          return (
                            <button
                              key={t._id}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => setTenant(t)}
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
                    <Button variant="ghost" onClick={() => setStep(0)}>
                      Quay lại
                    </Button>
                    <Button onClick={() => setStep(2)} disabled={!tenant}>
                      Tiếp: điều khoản
                    </Button>
                  </div>
                </div>
              ) : (
                <form onSubmit={createTenant} noValidate className="rounded-card border border-line bg-surface p-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Họ tên" error={newTenantErrors.name} required className="sm:col-span-2">
                      <Input value={newTenant.name} onChange={(e) => setNewTenant({ ...newTenant, name: e.target.value })} autoComplete="off" />
                    </Field>
                    <Field label="Số điện thoại" error={newTenantErrors.phone} required>
                      <Input inputMode="tel" value={newTenant.phone} onChange={(e) => setNewTenant({ ...newTenant, phone: e.target.value })} />
                    </Field>
                    <Field label="Email" error={newTenantErrors.email} required hint="Dùng để đăng nhập và nhận email nhắc tiền">
                      <Input type="email" value={newTenant.email} onChange={(e) => setNewTenant({ ...newTenant, email: e.target.value })} />
                    </Field>
                    <Field label="Số CCCD">
                      <Input inputMode="numeric" value={newTenant.idNumber} onChange={(e) => setNewTenant({ ...newTenant, idNumber: e.target.value })} />
                    </Field>
                    <Field label="Quê quán">
                      <Input value={newTenant.hometown} onChange={(e) => setNewTenant({ ...newTenant, hometown: e.target.value })} />
                    </Field>
                  </div>
                  <p className="mt-4 rounded-xl bg-sunken px-4 py-3 text-sm text-ink-2">
                    Tài khoản được tạo với mật khẩu <b>123456</b>. Người thuê dùng email trên để đăng nhập xem hóa đơn và gửi yêu cầu sửa chữa.
                  </p>
                  <div className="mt-5 flex justify-between">
                    <Button variant="ghost" onClick={() => setStep(0)}>
                      Quay lại
                    </Button>
                    <Button type="submit" icon={<UserPlus className="size-4" />} loading={creatingTenant}>
                      Tạo và chọn người này
                    </Button>
                  </div>
                </form>
              )}
            </section>
          )}

          {step === 2 && room && tenant && (
            <form onSubmit={submit} noValidate aria-labelledby="step-terms">
              <h2 id="step-terms" className="mb-4 text-lg font-bold">
                Điều khoản
              </h2>
              <div className="grid gap-4 rounded-card border border-line bg-surface p-5 sm:grid-cols-6">
                <Field label="Ngày bắt đầu" error={errors.startDate} required className="sm:col-span-2">
                  <Input type="date" value={terms.startDate} onChange={setTerm('startDate')} onBlur={blur('startDate')} />
                </Field>
                <Field label="Thời hạn" className="sm:col-span-2">
                  <Select value={terms.months} onChange={setTerm('months')}>
                    <option value="6">6 tháng</option>
                    <option value="12">12 tháng</option>
                    <option value="24">24 tháng</option>
                    <option value="custom">Tự chọn ngày</option>
                  </Select>
                </Field>
                <Field label="Ngày kết thúc" error={errors.endDate} required className="sm:col-span-2">
                  <Input type="date" value={terms.endDate} onChange={setTerm('endDate')} onBlur={blur('endDate')} disabled={terms.months !== 'custom'} />
                </Field>
                <Field label="Giá thuê" error={errors.rent} required hint={`Giá niêm yết ${formatVND(room.price)}`} className="sm:col-span-2">
                  <Input inputMode="numeric" value={terms.rent} onChange={setTerm('rent')} onBlur={blur('rent')} suffix="đ/th" />
                </Field>
                <Field label="Tiền cọc" error={errors.deposit} className="sm:col-span-2">
                  <Input inputMode="numeric" value={terms.deposit} onChange={setTerm('deposit')} onBlur={blur('deposit')} suffix="đ" />
                </Field>
                <Field label="Số người ở" error={errors.occupants} hint={`Tối đa ${room.maxPeople}`} className="sm:col-span-2">
                  <Input type="number" min={1} max={room.maxPeople} value={terms.occupants} onChange={setTerm('occupants')} onBlur={blur('occupants')} />
                </Field>
                <fieldset className="grid gap-4 rounded-xl bg-sunken p-4 sm:col-span-6 sm:grid-cols-2">
                  <legend className="sr-only">Chỉ số lúc bàn giao</legend>
                  <p className="text-sm font-semibold sm:col-span-2">Chỉ số lúc bàn giao phòng</p>
                  <Field label="Công tơ điện" error={errors.startElectric} required>
                    <Input inputMode="numeric" value={terms.startElectric} onChange={setTerm('startElectric')} onBlur={blur('startElectric')} suffix="kWh" />
                  </Field>
                  <Field label="Đồng hồ nước" error={errors.startWater} required>
                    <Input inputMode="numeric" value={terms.startWater} onChange={setTerm('startWater')} onBlur={blur('startWater')} suffix="m³" />
                  </Field>
                </fieldset>
                <Field label="Ghi chú" className="sm:col-span-6">
                  <Textarea value={terms.note} onChange={setTerm('note')} placeholder="Thỏa thuận riêng: nuôi thú cưng, giờ giấc, đồ đạc bàn giao…" />
                </Field>
              </div>
              <div className="mt-6 flex justify-between">
                <Button variant="ghost" onClick={() => setStep(1)}>
                  Quay lại
                </Button>
                <Button type="submit" loading={saving} icon={<UserRoundCheck className="size-4" />}>
                  Tạo hợp đồng
                </Button>
              </div>
            </form>
          )}
        </div>

        <aside className="h-fit rounded-card border border-line bg-surface p-5 lg:sticky lg:top-6" aria-label="Tóm tắt hợp đồng">
          <p className="text-sm font-bold">Tóm tắt</p>
          <dl className="mt-4 flex flex-col gap-4 text-sm">
            <div>
              <dt className="text-xs font-semibold text-muted">Phòng</dt>
              <dd className="mt-1">
                {room ? (
                  <span className="flex items-center gap-2.5">
                    <RoomPlate code={room.code} size="sm" />
                    <span className="truncate">{typeof room.property === 'string' ? '' : room.property.name}</span>
                  </span>
                ) : (
                  <span className="text-muted">Chưa chọn</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-muted">Người thuê</dt>
              <dd className="mt-1">
                {tenant ? (
                  <span className="flex items-center gap-2.5">
                    <Avatar name={tenant.name} size="sm" />
                    <span>
                      <span className="block font-semibold">{tenant.name}</span>
                      <span className="text-xs text-muted">{tenant.phone}</span>
                    </span>
                  </span>
                ) : (
                  <span className="text-muted">Chưa chọn</span>
                )}
              </dd>
            </div>
            {step === 2 && (
              <>
                <div>
                  <dt className="text-xs font-semibold text-muted">Thời hạn</dt>
                  <dd className="mt-1 font-semibold tnum">
                    {formatDate(terms.startDate)} – {formatDate(terms.endDate)}
                  </dd>
                </div>
                <div className="border-t border-dashed border-line-strong pt-4">
                  <dt className="text-xs font-semibold text-muted">Thu khi ký</dt>
                  <dd className="mt-1 text-xl font-bold tnum">
                    {formatVND((Number(digits(terms.rent)) || 0) + (Number(digits(terms.deposit)) || 0))}
                  </dd>
                  <p className="text-xs text-muted">Tháng đầu và tiền cọc</p>
                </div>
              </>
            )}
          </dl>
        </aside>
      </div>
    </div>
  )
}

export default ContractCreatePage
