import type { ComponentProps } from 'react'
import { cn } from '@/utils/cn'
export const Card = ({ className, ...p }: ComponentProps<'div'>) => <div className={cn('rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5', className)} {...p} />
export const Badge = ({ className, ...p }: ComponentProps<'span'>) => <span className={cn('inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-fg', className)} {...p} />
export const Skeleton = ({ className }: { className?: string }) => <div aria-hidden className={cn('animate-pulse rounded-xl bg-input', className)} />
