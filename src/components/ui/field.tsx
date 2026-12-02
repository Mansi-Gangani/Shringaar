import { cloneElement, useId, type ComponentProps, type ReactElement } from 'react'
import { cn } from '@/utils/cn'

const control = 'w-full rounded-xl border border-border bg-input px-3 text-base text-fg placeholder:text-muted hover:border-accent aria-invalid:border-error disabled:opacity-60 sm:text-sm'
export const Input = ({ className, ...p }: ComponentProps<'input'>) => <input className={cn(control, 'h-11', className)} {...p} />
export const Textarea = ({ className, ...p }: ComponentProps<'textarea'>) => <textarea className={cn(control, 'min-h-24 py-2.5', className)} {...p} />
export const Select = ({ className, ...p }: ComponentProps<'select'>) => <select className={cn(control, 'h-11', className)} {...p} />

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
