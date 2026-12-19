import {
  cloneElement,
  forwardRef,
  isValidElement,
  useId,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { CircleAlert } from 'lucide-react'
import { cn } from './cn'

interface FieldProps {
  label: ReactNode
  hint?: ReactNode
  error?: string
  required?: boolean
  className?: string
  children: ReactElement<{ id?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }>
}

export const Field = ({ label, hint, error, required, className, children }: FieldProps) => {
  const generatedId = useId()
  const id = (isValidElement(children) && children.props.id) || generatedId
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-[13px] font-semibold text-ink-2">
        {label}
        {required && (
          <span className="text-debt" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {isValidElement(children)
        ? cloneElement(children, { id, 'aria-invalid': Boolean(error) || undefined, 'aria-describedby': describedBy })
        : children}
      {hint && !error && (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="flex items-start gap-1 text-xs font-medium text-debt" role="alert">
          <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  )
}

export const controlClass =
  'w-full rounded-field border border-line-strong bg-surface px-3 text-[15px] text-ink placeholder:text-muted/80 transition-[border-color,box-shadow] hover:border-ink-2/50 focus:border-plate focus:outline-none focus:ring-3 focus:ring-plate/20 aria-invalid:border-debt aria-invalid:ring-debt/15 disabled:bg-sunken disabled:text-muted'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { suffix?: ReactNode }>(
  ({ className, suffix, ...rest }, ref) =>
    suffix ? (
      <div className="relative">
        <input ref={ref} className={cn(controlClass, 'h-11 pr-14', className)} {...rest} />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted">{suffix}</span>
      </div>
    ) : (
      <input ref={ref} className={cn(controlClass, 'h-11', className)} {...rest} />
    ),
)
Input.displayName = 'Input'

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(({ className, children, ...rest }, ref) => (
  <select
    ref={ref}
    className={cn(
      controlClass,
      'h-11 appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2020%2020%22%20fill%3D%22%235d6a82%22%3E%3Cpath%20d%3D%22M5.5%207.5l4.5%204.5%204.5-4.5%22%20stroke%3D%22%235d6a82%22%20stroke-width%3D%221.6%22%20fill%3D%22none%22%20stroke-linecap%3D%22round%22/%3E%3C/svg%3E")] bg-[length:18px] bg-[right_10px_center] bg-no-repeat pr-9',
      className,
    )}
    {...rest}
  >
    {children}
  </select>
))
Select.displayName = 'Select'

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...rest }, ref) => (
  <textarea ref={ref} className={cn(controlClass, 'min-h-28 py-2.5 leading-relaxed', className)} {...rest} />
))
Textarea.displayName = 'Textarea'
