import { ImageUp } from 'lucide-react'
import { useId, useState } from 'react'
import { IMAGE_TYPES, validateImageFile } from '@/schemas'
import { cn } from '@/utils/cn'

export function ImageDropzone({ preview, onFile, error, onError }: { preview: React.ReactNode; onFile: (f: File) => void; error: string | null; onError: (e: string | null) => void }) {
  const id = useId()
  const [over, setOver] = useState(false)
  const accept = (files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    const problem = files.length > 1 ? 'Add one image at a time.' : validateImageFile(file)
    onError(problem)
    if (!problem) onFile(file)
  }
  return (
    <div>
      <label htmlFor={id}
        onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); accept(e.dataTransfer.files) }}
        className={cn('relative flex aspect-square cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed bg-input text-center focus-within:outline-2 focus-within:outline-ring hover:border-accent', over ? 'border-accent bg-accent-soft' : error ? 'border-error' : 'border-border')}>
        {preview ?? (
          <span className="p-6">
            <ImageUp className="mx-auto mb-2 size-8 text-accent-text" aria-hidden />
            <span className="block text-sm font-semibold">Drag a photo here or choose a file</span>
            <span className="mt-1 block text-xs text-muted">JPG, PNG or WEBP, up to 10 MB</span>
          </span>
        )}
        <input id={id} type="file" accept={IMAGE_TYPES.join(',')} className="sr-only" aria-label="Clothing image" onChange={(e) => { accept(e.target.files); e.target.value = '' }} />
      </label>
      {preview && <p className="mt-2 text-center text-xs text-muted">Click or drop another image to replace it.</p>}
      {error && <p role="alert" className="mt-2 text-sm text-error">{error}</p>}
    </div>
  )
}
