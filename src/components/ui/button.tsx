import { cva, type VariantProps } from 'class-variance-authority'
import { LoaderCircle } from 'lucide-react'
import { Slot } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/utils/cn'

const buttonStyles = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-accent text-accent-fg hover:brightness-105 active:brightness-95',
        outline: 'border border-border bg-card text-fg hover:bg-input active:bg-accent-soft',
        ghost: 'text-fg hover:bg-input active:bg-accent-soft',
        danger: 'border border-error/40 bg-card text-error hover:bg-error/10',
      },
      size: { sm: 'h-9 px-3', md: 'h-11 px-5', icon: 'size-10' },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)
type Props = ComponentProps<'button'> & VariantProps<typeof buttonStyles> & { asChild?: boolean; loading?: boolean }

export function Button({ className, variant, size, asChild, loading, children, disabled, type = 'button', ...props }: Props) {
  const classes = cn(buttonStyles({ variant, size }), className)
  if (asChild) return <Slot.Root className={classes} {...props}>{children}</Slot.Root>
  return (
    <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading && <LoaderCircle className="animate-spin" aria-hidden />}
      {children}
    </button>
  )
}
