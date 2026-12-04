/**
 * Removes a plain backdrop (wall, bed sheet, table, floor) from a photo of clothing.
 * Not machine learning: it finds the backdrop colour from the photo's edges and removes the
 * connected area of similar colour. It gives up, and the original is kept, when the backdrop is
 * not plain enough or when the garment is almost the same colour as the backdrop.
 * Pure functions on RGBA arrays so they can be unit-tested without a browser.
 */
export type CutoutResult =
  | { ok: true; data: Uint8ClampedArray; width: number; height: number; removedShare: number }
  | { ok: false; reason: 'transparent' | 'busy' | 'garment-matches' | 'nothing' }

export const CUTOUT_MESSAGES = {
  transparent: 'This photo already has a transparent background.',
  busy: 'The background is not plain enough to remove automatically, so the original photo is kept. A plain wall or sheet works best.',
  'garment-matches': 'The clothing is too close to the background colour to separate safely, so the original photo is kept.',
  nothing: 'No background was found to remove, so the original photo is kept.',
} as const

const TOLERANCE = 52
const dist = (d: Uint8ClampedArray, i: number, r: number, g: number, b: number) => Math.hypot(d[i] - r, d[i + 1] - g, d[i + 2] - b)
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] }

export function removeBackdrop(src: Uint8ClampedArray, width: number, height: number): CutoutResult {
  const n = width * height
  const ring: number[] = []
  for (let x = 0; x < width; x++) { ring.push(x, (height - 1) * width + x) }
  for (let y = 1; y < height - 1; y++) { ring.push(y * width, y * width + width - 1) }

  if (ring.filter((p) => src[p * 4 + 3] < 16).length / ring.length >= 0.85) return { ok: false, reason: 'transparent' }

  const opaque = ring.filter((p) => src[p * 4 + 3] >= 16)
  const bgR = median(opaque.map((p) => src[p * 4])), bgG = median(opaque.map((p) => src[p * 4 + 1])), bgB = median(opaque.map((p) => src[p * 4 + 2]))
  const plain = ring.filter((p) => dist(src, p * 4, bgR, bgG, bgB) <= TOLERANCE).length / ring.length
  if (plain < 0.85) return { ok: false, reason: 'busy' }

  // Flood fill from the edges through pixels that resemble the backdrop.
  const isBg = new Uint8Array(n)
  const stack: number[] = []
  const near = (p: number) => src[p * 4 + 3] < 16 || dist(src, p * 4, bgR, bgG, bgB) <= TOLERANCE
  for (const p of ring) if (!isBg[p] && near(p)) { isBg[p] = 1; stack.push(p) }
  while (stack.length) {
    const p = stack.pop()!
    const x = p % width
    const around = [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p >= width ? p - width : -1, p < n - width ? p + width : -1]
    for (const q of around) if (q >= 0 && !isBg[q] && near(q)) { isBg[q] = 1; stack.push(q) }
  }

  // Keep the main garment plus any other sizeable pieces (a pair of shoes); drop specks.
  const label = new Int32Array(n)
  const sizes: number[] = [0]
  for (let start = 0; start < n; start++) {
    if (isBg[start] || label[start]) continue
    const id = sizes.length; let size = 0
    label[start] = id; stack.push(start)
    while (stack.length) {
      const p = stack.pop()!; size++
      const x = p % width
      for (const q of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p >= width ? p - width : -1, p < n - width ? p + width : -1]) {
        if (q >= 0 && !isBg[q] && !label[q]) { label[q] = id; stack.push(q) }
      }
    }
    sizes.push(size)
  }
  const largest = Math.max(0, ...sizes)
  if (largest === 0) return { ok: false, reason: 'nothing' }
  const keep = sizes.map((s) => s >= largest * 0.05)

  const out = new Uint8ClampedArray(src)
  let kept = 0, minX = width, minY = height, maxX = -1, maxY = -1
  for (let p = 0; p < n; p++) {
    const alphaIdx = p * 4 + 3
    if (isBg[p] || !keep[label[p]]) { out[alphaIdx] = 0; continue }
    // Soften pixels at the cut edge that are still partly backdrop-coloured.
    const x = p % width, y = (p / width) | 0
    const edge = [x > 0 && isBg[p - 1], x < width - 1 && isBg[p + 1], y > 0 && isBg[p - width], y < height - 1 && isBg[p + width]].some(Boolean)
    if (edge) {
      const d = dist(src, p * 4, bgR, bgG, bgB)
      out[alphaIdx] = Math.round(src[alphaIdx] * Math.min(1, Math.max(0.15, (d - TOLERANCE * 0.5) / (TOLERANCE * 1.2))))
    }
    kept++
    if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y
  }
  const share = kept / n
  if (share < 0.08) return { ok: false, reason: 'garment-matches' }
  if (share > 0.97) return { ok: false, reason: 'nothing' }

  // Crop to the clothing with a small margin.
  const pad = Math.round(Math.max(maxX - minX, maxY - minY) * 0.04)
  const x0 = Math.max(0, minX - pad), y0 = Math.max(0, minY - pad), x1 = Math.min(width - 1, maxX + pad), y1 = Math.min(height - 1, maxY + pad)
  const w = x1 - x0 + 1, h = y1 - y0 + 1
  const cropped = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++) cropped.set(out.subarray(((y0 + y) * width + x0) * 4, ((y0 + y) * width + x1 + 1) * 4), y * w * 4)
  return { ok: true, data: cropped, width: w, height: h, removedShare: 1 - share }
}

/** Browser wrapper: returns a transparent WEBP when the backdrop could be removed, otherwise the original file. */
export async function cutOutBackground(file: File, maxSide = 1000): Promise<{ file: File; applied: boolean; message: string }> {
  const { loadImage, canvasToBlob } = await import('./image')
  const url = URL.createObjectURL(file)
  try {
    const img = await loadImage(url)
    const ratio = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio)); canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio))
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const result = removeBackdrop(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)
    if (!result.ok) return { file, applied: false, message: CUTOUT_MESSAGES[result.reason] }
    const out = document.createElement('canvas'); out.width = result.width; out.height = result.height
    out.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(result.data), result.width, result.height), 0, 0)
    const blob = await canvasToBlob(out, 'image/webp', 0.92)
    return { file: new File([blob], `${file.name.replace(/\.[^.]+$/, '')}-cutout.webp`, { type: 'image/webp' }), applied: true, message: 'Background removed. Untick the box below to use the original photo instead.' }
  } finally {
    URL.revokeObjectURL(url)
  }
}
