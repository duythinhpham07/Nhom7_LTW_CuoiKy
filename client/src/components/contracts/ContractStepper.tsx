import { Check } from 'lucide-react'
import { cn } from '../ui/cn'

const STEPS = ['Chọn phòng', 'Người thuê', 'Điều khoản']

export const ContractStepper = ({ step }: { step: number }) => (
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
