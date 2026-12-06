import { Eye, EyeOff } from 'lucide-react'
import { cloneElement, useId, useState, type ComponentProps, type ReactElement } from 'react'
import { cn } from '@/utils/cn'

const control = 'w-full rounded-xl border border-border bg-input px-3 text-base text-fg placeholder:text-muted hover:border-accent aria-invalid:border-error disabled:opacity-60 sm:text-sm'
export const Input = ({ className, ...p }: ComponentProps<'input'>) => <input className={cn(control, 'h-11', className)} {...p} />
export const Textarea = ({ className, ...p }: ComponentProps<'textarea'>) => <textarea className={cn(control, 'min-h-24 py-2.5', className)} {...p} />
export const Select = ({ className, ...p }: ComponentProps<'select'>) => <select className={cn(control, 'h-11', className)} {...p} />

/** Password field with a control to reveal or hide the typed value. */
export function PasswordInput({ className, id, disabled, ...p }: Omit<ComponentProps<'input'>, 'type'>) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <Input id={id} disabled={disabled} type={visible ? 'text' : 'password'} autoCapitalize="off" autoCorrect="off" spellCheck={false} className={cn('pr-11', className)} {...p} />
      <button type="button" disabled={disabled} aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible} aria-controls={id}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-muted hover:text-fg disabled:opacity-60"
        onClick={() => setVisible((v) => !v)}>
        {visible ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
      </button>
    </div>
  )
}

/** Label + control + error, wired together for screen readers. */
export function Field({ label, error, hint, children, className }: {
  label: string; error?: string; hint?: string; className?: string
  children: ReactElement<{ id?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }>
}) {
  const id = useId()
  const note = error ?? hint
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      {cloneElement(children, { id, 'aria-invalid': !!error, 'aria-describedby': note ? `${id}-note` : undefined })}
      {note && <p id={`${id}-note`} className={cn('text-xs', error ? 'text-error' : 'text-muted')}>{note}</p>}
    </div>
  )
}
