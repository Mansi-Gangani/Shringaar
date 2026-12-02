import { CircleAlert, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/card'
import { errorMessage } from '@/utils/errors'

export const PageHeader = ({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) => (
  <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div className="min-w-0">
      <h1 className="text-2xl font-bold break-words sm:text-3xl">{title}</h1>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </header>
)
export const EmptyState = ({ icon: Icon, title, message, action }: { icon: LucideIcon; title: string; message: string; action?: ReactNode }) => (
  <div className="flex flex-col items-center rounded-2xl border border-dashed border-border px-6 py-12 text-center">
    <Icon className="mb-3 size-8 text-accent-text" aria-hidden />
    <h2 className="text-lg font-semibold">{title}</h2>
    <p className="mt-1 max-w-md text-sm text-muted">{message}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
)
export const ErrorState = ({ error, onRetry }: { error: unknown; onRetry?: () => void }) => (
  <div role="alert" className="flex flex-col items-center rounded-2xl border border-error/40 px-6 py-10 text-center">
    <CircleAlert className="mb-2 size-7 text-error" aria-hidden />
    <p className="text-sm">{errorMessage(error)}</p>
    {onRetry && <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>Try again</Button>}
  </div>
)
export const GridSkeleton = ({ count = 8 }: { count?: number }) => (
  <div role="status" aria-label="Loading" className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
    {Array.from({ length: count }, (_, i) => <Skeleton key={i} className="aspect-[4/5]" />)}
  </div>
)
export const PageLoader = () => (
  <div role="status" aria-label="Loading" className="space-y-4 p-1"><Skeleton className="h-9 w-56" /><Skeleton className="h-64 w-full" /></div>
)

interface QueryLike<T> { data: T | undefined; error: unknown; isPending: boolean; refetch: () => unknown }
/** Standard loading / error / retry handling around query data. */
export function QueryView<T>({ query, children, loading = <PageLoader /> }: { query: QueryLike<T>; children: (data: T) => ReactNode; loading?: ReactNode }) {
  if (query.data !== undefined) return <>{children(query.data)}</>
  if (query.isPending) return <>{loading}</>
  return <ErrorState error={query.error} onRetry={() => void query.refetch()} />
}
