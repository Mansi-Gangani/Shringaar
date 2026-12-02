import { supabase } from './supabase/client'
import { supabaseKey, supabaseUrl } from './supabase/config'
import { extensionFor } from '@/utils/image'

export type Bucket = 'wardrobe-images' | 'mannequin-assets' | 'outfit-previews' | 'profile-avatars'
export const BUCKETS: Bucket[] = ['wardrobe-images', 'mannequin-assets', 'outfit-previews', 'profile-avatars']
const SIGNED_SECONDS = 3600

/** Uploads to `<userId>/<uuid>.<ext>` with real progress (the SDK upload does not report it). */
export async function uploadImage(bucket: Bucket, userId: string, blob: Blob, onProgress?: (pct: number) => void): Promise<string> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Your session has expired. Sign in again.')
  const path = `${userId}/${crypto.randomUUID()}.${extensionFor(blob.type)}`
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${supabaseUrl}/storage/v1/object/${bucket}/${path}`)
    xhr.setRequestHeader('authorization', `Bearer ${token}`)
    xhr.setRequestHeader('apikey', supabaseKey)
    xhr.setRequestHeader('content-type', blob.type)
    xhr.setRequestHeader('x-upsert', 'false')
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100))
    xhr.onerror = () => reject(new Error('Upload failed. Check your connection and try again.'))
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve()
      let message = `Upload failed (${xhr.status}).`
      try { message = JSON.parse(xhr.responseText).message ?? message } catch { /* keep default */ }
      reject(new Error(message))
    }
    xhr.send(blob)
  })
  return path
}

/** Best-effort cleanup: a leftover file must never fail the user's action. */
export async function removeFiles(bucket: Bucket, paths: (string | null | undefined)[]): Promise<void> {
  const real = paths.filter((p): p is string => !!p && !p.startsWith('builtin:'))
  if (!real.length) return
  const { error } = await supabase.storage.from(bucket).remove(real)
  if (error) console.warn('Could not remove files', error.message)
}

type Waiter = { resolve: (url: string) => void; reject: (e: unknown) => void }
const queues = new Map<Bucket, Map<string, Waiter[]>>()

/** Signed URL requests made in the same tick are sent as one batch per bucket. */
export function signedUrl(bucket: Bucket, path: string): Promise<string> {
  return new Promise((resolve, reject) => {
    let queue = queues.get(bucket)
    if (!queue) {
      queue = new Map()
      queues.set(bucket, queue)
      setTimeout(() => void flush(bucket), 10)
    }
    queue.set(path, [...(queue.get(path) ?? []), { resolve, reject }])
  })
}
async function flush(bucket: Bucket) {
  const queue = queues.get(bucket)!
  queues.delete(bucket)
  try {
    const { data, error } = await supabase.storage.from(bucket).createSignedUrls([...queue.keys()], SIGNED_SECONDS)
    if (error) throw error
    for (const [path, waiters] of queue) {
      const hit = data.find((d) => d.path === path)
      for (const w of waiters) {
        if (hit?.signedUrl && !hit.error) w.resolve(hit.signedUrl)
        else w.reject(new Error('Image not found'))
      }
    }
  } catch (e) {
    for (const waiters of queue.values()) waiters.forEach((w) => w.reject(e))
  }
}

export async function removeAllUserFiles(userId: string): Promise<void> {
  for (const bucket of BUCKETS) {
    for (;;) {
      const { data, error } = await supabase.storage.from(bucket).list(userId, { limit: 100 })
      if (error) throw error
      if (!data.length) break
      const res = await supabase.storage.from(bucket).remove(data.map((f) => `${userId}/${f.name}`))
      if (res.error) throw res.error
      if (!res.data.length) break
    }
  }
}
