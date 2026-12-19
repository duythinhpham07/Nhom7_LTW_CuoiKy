import { useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { ArrowLeft, UserRoundCheck } from 'lucide-react'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges'
import { ApiError, api } from '../../lib/api'
import type { Contract, Room } from '../../lib/types'
import { formatVND, toInputDate } from '../../lib/format'
import { Button } from '../../components/ui/Button'
import { Field, Input, Select, Textarea } from '../../components/ui/Field'
import { ContractStepper } from '../../components/contracts/ContractStepper'
import { RoomPicker } from '../../components/contracts/RoomPicker'
import { TenantPicker, type TenantPick } from '../../components/contracts/TenantPicker'
import { ContractSummary } from '../../components/contracts/ContractSummary'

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

const ContractCreatePage = () => {
  useDocumentTitle('Tạo hợp đồng')
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [step, setStep] = useState(0)
  const [roomId, setRoomId] = useState(params.get('phong') ?? '')
  const [room, setRoom] = useState<Room | null>(null)
  const [tenant, setTenant] = useState<TenantPick | null>(null)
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

  useUnsavedChanges(!done && (Boolean(roomId) || Boolean(tenant)), 'Hợp đồng đang tạo dở sẽ mất. Vẫn rời trang?')

  const chooseRoom = (r: Room) => {
    setRoomId(r._id)
    setRoom(r)
    setTerms((prev) => ({ ...prev, rent: String(r.price), deposit: prev.deposit || String(r.price) }))
  }

  const goToTenant = (r: Room) => {
    if (r._id !== room?._id || !terms.rent) chooseRoom(r)
    setStep(1)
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

  const setTerm = (key: keyof Terms) => (event: { target: { value: string } }) => {
    const next = { ...terms, [key]: event.target.value }
    if ((key === 'startDate' || key === 'months') && next.months !== 'custom' && next.startDate) {
      next.endDate = addMonths(next.startDate, Number(next.months))
    }
    setTerms(next)
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: validateTerms(next)[key] }))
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
        <ContractStepper step={step} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          {step === 0 && <RoomPicker selectedId={roomId} onSelect={chooseRoom} onNext={goToTenant} />}

          {step === 1 && room && (
            <TenantPicker roomCode={room.code} selected={tenant} onSelect={setTenant} onBack={() => setStep(0)} onNext={() => setStep(2)} />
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

        <ContractSummary
          room={room}
          tenant={tenant}
          period={
            step === 2
              ? {
                  startDate: terms.startDate,
                  endDate: terms.endDate,
                  dueAtSigning: (Number(digits(terms.rent)) || 0) + (Number(digits(terms.deposit)) || 0),
                }
              : undefined
          }
        />
      </div>
    </div>
  )
}

export default ContractCreatePage
