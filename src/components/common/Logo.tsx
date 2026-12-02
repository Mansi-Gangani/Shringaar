import { cn } from '@/utils/cn'
/** Official logo, never stretched. Dark mode adds its champagne backdrop for contrast. */
export const Logo = ({ className }: { className?: string }) => (
  <span className="inline-block rounded-xl bg-(--logo-plate) px-2 py-1">
    <img src="/images/shringaar-logo.png" alt="SHRINGAAR" width={900} height={677} className={cn('h-16 w-auto', className)} />
  </span>
)
