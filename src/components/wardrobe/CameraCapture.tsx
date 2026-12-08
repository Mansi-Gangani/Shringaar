import { Camera, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/dialog'
import { canvasToBlob } from '@/utils/image'

type Stage = 'explain' | 'starting' | 'live' | 'review' | 'error'

function cameraErrorMessage(e: unknown): string {
  const name = e instanceof DOMException ? e.name : ''
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) return 'The camera needs a secure (https) connection and a browser that supports it. Please upload a photo from your files instead.'
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'Camera access was blocked. To allow it, click the lock or camera icon in the address bar, set Camera to Allow, then reload this page. You can also upload a photo from your files instead.'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No camera was found on this device. You can upload a photo from your files instead.'
  if (name === 'NotReadableError' || name === 'AbortError') return 'The camera is being used by another app. Close that app and try again.'
  return 'The camera could not be started. You can upload a photo from your files instead.'
}

/** Explains why the camera is needed before the browser's own permission prompt appears. Mount it only while open. */
export function CameraCapture({ onClose, onPhoto }: { onClose: () => void; onPhoto: (f: File) => void }) {
  const [stage, setStage] = useState<Stage>('explain')
  const [error, setError] = useState('')
  const [shot, setShot] = useState<{ blob: Blob; url: string } | null>(null)
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)

  const stop = useCallback(() => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null }, [])
  const shotUrl = useRef<string | null>(null)
  useEffect(() => () => { stop(); if (shotUrl.current) URL.revokeObjectURL(shotUrl.current) }, [stop])
  useEffect(() => { if (stage === 'live' && video.current && stream.current) video.current.srcObject = stream.current }, [stage])

  const start = async () => {
    setStage('starting'); setError('')
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported')
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false })
      setStage('live')
    } catch (e) { stop(); setError(cameraErrorMessage(e)); setStage('error') }
  }
  const snap = async () => {
    const v = video.current
    if (!v || !v.videoWidth) return
    const canvas = document.createElement('canvas'); canvas.width = v.videoWidth; canvas.height = v.videoHeight
    canvas.getContext('2d')!.drawImage(v, 0, 0)
    const blob = await canvasToBlob(canvas, 'image/jpeg', 0.92)
    stop(); shotUrl.current = URL.createObjectURL(blob); setShot({ blob, url: shotUrl.current }); setStage('review')
  }
  const retake = () => { if (shotUrl.current) URL.revokeObjectURL(shotUrl.current); shotUrl.current = null; setShot(null); void start() }
  const use = () => { if (shot) { onPhoto(new File([shot.blob], 'camera-photo.jpg', { type: 'image/jpeg' })); onClose() } }

  return (
    <Modal open onClose={onClose} title={stage === 'explain' ? 'Allow camera access?' : 'Take a photo'}
      description={stage === 'explain' ? 'SHRINGAAR can use your camera to photograph a piece of clothing.' : undefined}>
      {stage === 'explain' && (
        <div className="space-y-4">
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
            <li>Your browser will ask for permission next. Choose <strong className="text-fg">Allow</strong> to continue.</li>
            <li>The camera is on only while this window is open. Nothing is recorded.</li>
            <li>Only the photo you choose to keep is saved, and only after you press Save item.</li>
            <li>You can say no and upload a photo from your files instead.</li>
          </ul>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={onClose}>Not now</Button><Button onClick={() => void start()}><Camera />Continue</Button></div>
        </div>
      )}
      {stage === 'starting' && <p role="status" className="py-8 text-center text-sm text-muted">Waiting for camera permission…</p>}
      {stage === 'live' && (
        <div className="space-y-3">
          <video ref={video} autoPlay playsInline muted aria-label="Camera preview" className="aspect-square w-full rounded-xl bg-black object-cover" />
          <p className="text-xs text-muted">Lay the item flat on a plain wall, bed sheet or floor so the background can be removed cleanly.</p>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={onClose}>Cancel</Button><Button onClick={() => void snap()}><Camera />Take photo</Button></div>
        </div>
      )}
      {stage === 'review' && shot && (
        <div className="space-y-3">
          <img src={shot.url} alt="Photo you just took" className="aspect-square w-full rounded-xl bg-black object-contain" />
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={retake}><RefreshCw />Retake</Button><Button onClick={use}>Use this photo</Button></div>
        </div>
      )}
      {stage === 'error' && (
        <div className="space-y-4">
          <p role="alert" className="text-sm text-error">{error}</p>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={onClose}>Close</Button><Button onClick={() => void start()}>Try again</Button></div>
        </div>
      )}
    </Modal>
  )
}
