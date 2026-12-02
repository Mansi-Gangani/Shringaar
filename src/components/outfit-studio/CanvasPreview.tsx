import { useEffect, useState } from 'react'
import { Skeleton } from '@/components/ui/card'
import { cn } from '@/utils/cn'

/** Shows the result of a canvas renderer; `signature` changes when it must redraw. */
export function CanvasPreview({ signature, render, alt, className }: { signature: string; render: () => Promise<HTMLCanvasElement>; alt: string; className?: string }) {
  const [state, setState] = useState<{ signature: string; url?: string; error?: boolean }>({ signature: '' })
  useEffect(() => {
    let live = true
    render().then((c) => live && setState({ signature, url: c.toDataURL('image/png') })).catch(() => live && setState({ signature, error: true }))
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `signature` captures everything render() reads
  }, [signature])
  if (state.error) return <p role="alert" className="rounded-xl bg-error/10 p-4 text-sm text-error">Some images could not be loaded. Check the items in this outfit.</p>
  if (!state.url) return <Skeleton className={cn('aspect-[4/5] w-full', className)} />
  return <img src={state.url} alt={alt} data-ready={state.signature === signature} className={cn('w-full rounded-xl', className)} />
}
