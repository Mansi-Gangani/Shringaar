export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous' // needed to export canvases containing Storage images
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not load an image.'))
    img.src = src
  })
}
export function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/webp', quality = 0.88): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not process the image.'))), type, quality))
}
/** Downscales large photos before upload (keeps transparency). */
export async function optimizeImage(file: File, maxSide = 1600): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const img = await loadImage(url)
    const ratio = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
    if (ratio === 1 && file.size < 600 * 1024) return file
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio))
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    const out = await canvasToBlob(canvas)
    return out.size < file.size ? out : file
  } finally {
    URL.revokeObjectURL(url)
  }
}
export const extensionFor = (mime: string) => (mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg')

/** A custom mannequin asset must use the shared frame and have a transparent background. */
export async function checkMannequinAsset(file: File, width: number, height: number): Promise<string | null> {
  if (file.type !== 'image/png') return 'The mannequin asset must be a PNG file.'
  if (file.size > 3 * 1024 * 1024) return 'The mannequin asset must be 3 MB or smaller.'
  const url = URL.createObjectURL(file)
  try {
    const img = await loadImage(url)
    if (img.naturalWidth !== width || img.naturalHeight !== height)
      return `The asset must be exactly ${width} × ${height} px (this one is ${img.naturalWidth} × ${img.naturalHeight}).`
    const canvas = document.createElement('canvas')
    canvas.width = width; canvas.height = height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(img, 0, 0)
    const corners = [[0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1]]
    if (corners.some(([x, y]) => ctx.getImageData(x, y, 1, 1).data[3] > 10)) return 'The asset needs a transparent background.'
    return null
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Pixels of a photo, shrunk so reading them stays fast. Throws when the browser blocks reading the image. */
export async function readPixels(src: string, maxSide = 480): Promise<ImageData> {
  const img = await loadImage(src)
  const ratio = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio)); canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  return ctx.getImageData(0, 0, canvas.width, canvas.height)
}
