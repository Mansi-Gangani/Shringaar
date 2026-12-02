import { ImageOff } from 'lucide-react'
import { useState } from 'react'
import { useSignedUrl } from '@/hooks/queries'
import type { Bucket } from '@/services/storage.service'
import { cn } from '@/utils/cn'

/** Lazy image from a private bucket, via a short-lived signed URL. */
export function StorageImage({ bucket, path, alt, className }: { bucket: Bucket; path: string | null | undefined; alt: string; className?: string }) {
  const { data, isError } = useSignedUrl(bucket, path)
  const [failed, setFailed] = useState<string | null>(null)
  if (!path || isError || (data && failed === data)) {
    return <div role="img" aria-label={`${alt} (image unavailable)`} className={cn('grid place-items-center bg-input text-muted', className)}><ImageOff className="size-6" aria-hidden /></div>
  }
  if (!data) return <div aria-hidden className={cn('animate-pulse bg-input', className)} />
  return <img src={data} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(data)} className={cn('bg-input object-contain', className)} />
}
