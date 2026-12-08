import { COLORS, type ColorKey } from '@/constants/colors'
import type { WardrobeItem } from '@/types'
import { COLOR_FAMILIES, NAMED_COLORS, type NamedColor } from '@/constants/colorNames'

/* Colour maths used to name colours, find the closest base colour and read colours from photos.
   Pure functions on plain numbers and RGBA arrays, so they can be unit-tested without a browser. */

export type Rgb = [number, number, number]
export type Lab = [number, number, number]

export const HEX_RE = /^#[0-9a-f]{6}$/
export const normalizeHex = (hex: string): string | null => {
  const h = hex.trim().toLowerCase().replace(/^(?!#)/, '#')
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(h)
  const full = short ? `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}` : h
  return HEX_RE.test(full) ? full : null
}
export const hexToRgb = (hex: string): Rgb => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
export const rgbToHex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`

const lin = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
export function rgbToLab([r, g, b]: Rgb): Lab {
  const R = lin(r), G = lin(g), B = lin(b)
  const x = (R * 0.4124564 + G * 0.3575761 + B * 0.1804375) / 0.95047
  const y = R * 0.2126729 + G * 0.7151522 + B * 0.072175
  const z = (R * 0.0193339 + G * 0.119192 + B * 0.9503041) / 1.08883
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116)
  const fx = f(x), fy = f(y), fz = f(z)
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]
}
export const hexToLab = (hex: string) => rgbToLab(hexToRgb(hex))
/** Perceptual distance (CIE76). Around 2 is barely visible, around 10 is clearly a different shade. */
export const deltaE = (a: Lab, b: Lab) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
export const colorDistance = (a: string, b: string) => deltaE(hexToLab(a), hexToLab(b))

export function rgbToHsl([r, g, b]: Rgb): [number, number, number] {
  const R = r / 255, G = g / 255, B = b / 255
  const max = Math.max(R, G, B), min = Math.min(R, G, B), l = (max + min) / 2, d = max - min
  if (d === 0) return [0, 0, l]
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = max === R ? ((G - B) / d + (G < B ? 6 : 0)) : max === G ? (B - R) / d + 2 : (R - G) / d + 4
  return [h * 60, s, l]
}

/** True when white or black text reads better on this colour. */
export const isLight = (hex: string) => { const [r, g, b] = hexToRgb(hex); return 0.299 * r + 0.587 * g + 0.114 * b > 150 }

/* ---------- Naming ---------- */

export interface NamedMatch { name: string; hex: string; family: string; distance: number }
let labs: Lab[] | null = null
const namedLabs = () => (labs ??= NAMED_COLORS.map((c) => hexToLab(c[1])))
const toMatch = (c: NamedColor, distance: number): NamedMatch => ({ name: c[0], hex: c[1], family: COLOR_FAMILIES[c[2]], distance })

/** The closest named shade from the colour guide. */
export function nearestNamed(hex: string): NamedMatch {
  const lab = hexToLab(hex)
  const all = namedLabs()
  let best = 0, bestD = Infinity
  for (let i = 0; i < all.length; i++) { const d = deltaE(lab, all[i]); if (d < bestD) { bestD = d; best = i } }
  return toMatch(NAMED_COLORS[best], bestD)
}
/** Looks a shade up by its exact name (first listing wins when a name appears twice). */
export function namedByName(name: string): NamedMatch | null {
  const c = NAMED_COLORS.find((x) => x[0].toLowerCase() === name.trim().toLowerCase())
  return c ? toMatch(c, 0) : null
}
export const namedByHex = (hex: string): NamedMatch | null => { const c = NAMED_COLORS.find((x) => x[1] === hex); return c ? toMatch(c, 0) : null }

/* ---------- Base colour ---------- */

/**
 * Maps any colour to one of the app's 20 base colours. The outfit rules (matching, filters, statistics)
 * work on those base colours, so a picked shade such as "Burgundy" still behaves as "maroon".
 * The 20 base colours are too far apart for a plain nearest-colour search (pale blues would become cream),
 * so this goes by hue, lightness and saturation instead.
 */
export function baseColorKey(hex: string): ColorKey {
  const rgb = hexToRgb(hex)
  const [h, s, l] = rgbToHsl(rgb)
  const lab = rgbToLab(rgb)
  if (s < 0.12 || Math.hypot(lab[1], lab[2]) < 6) return l < 0.18 ? 'black' : l > 0.93 ? 'white' : l > 0.74 ? 'silver' : 'grey'
  if (l < 0.12 || (l < 0.3 && s < 0.2)) return 'black'
  if (l > 0.92) return 'white'
  if (h >= 20 && h < 65 && l > 0.8 && s > 0.3) return 'cream'
  if (h >= 22 && h < 50 && s >= 0.15 && s <= 0.65 && l >= 0.62 && l <= 0.8) return 'beige'
  if (h >= 10 && h < 40 && s < 0.86 && (l < 0.5 || (s < 0.6 && l < 0.62))) return 'brown'
  if (h < 12 || h >= 345) return l < 0.32 ? 'maroon' : l > 0.68 ? 'pink' : 'red'
  if (h < 42) return l > 0.8 ? 'beige' : 'orange'
  if (h < 52) return l < 0.38 ? 'olive' : s <= 0.65 && l > 0.45 && l < 0.72 ? 'gold' : l > 0.6 ? 'yellow' : 'mustard'
  if (h < 65) return l < 0.35 ? 'olive' : s > 0.45 && l >= 0.4 ? 'yellow' : l < 0.62 ? 'olive' : 'cream'
  if (h < 90) return l < 0.35 ? 'olive' : 'green'
  if (h < 165) return h < 100 && l < 0.35 ? 'olive' : 'green'
  if (h < 185) return 'teal'
  if (h < 255) return l < 0.3 ? 'navy' : 'blue'
  if (h < 325) return l < 0.45 || (h < 300 && l < 0.7) ? 'purple' : 'pink'
  return l < 0.3 ? 'maroon' : l < 0.5 ? (h < 330 ? 'purple' : 'red') : 'pink'
}

/** The app's own colour as a named shade, used for items saved before shades were stored. */
export const legacyShade = (key: ColorKey) => ({ name: COLORS[key].label, hex: COLORS[key].hex })
export interface Shade { name: string; hex: string }
type ItemColours = Pick<WardrobeItem, 'primary_color' | 'secondary_color' | 'primary_color_name' | 'primary_color_hex' | 'secondary_color_name' | 'secondary_color_hex'>
/** The exact shade of an item's main colour, or the base colour's own name and hex for items saved earlier. */
export const primaryShade = (i: ItemColours): Shade =>
  i.primary_color_name && i.primary_color_hex ? { name: i.primary_color_name, hex: i.primary_color_hex } : legacyShade(i.primary_color)
export const secondaryShade = (i: ItemColours): Shade | null =>
  !i.secondary_color ? null : i.secondary_color_name && i.secondary_color_hex ? { name: i.secondary_color_name, hex: i.secondary_color_hex } : legacyShade(i.secondary_color)

/* ---------- Reading colours from pixels ---------- */

export interface FoundColor { hex: string; share: number }

const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] }

/** Average colour of a small square around a point, ignoring see-through pixels. Null when nothing opaque is there. */
export function sampleColor(data: Uint8ClampedArray, width: number, height: number, cx: number, cy: number, radius = 3): string | null {
  let r = 0, g = 0, b = 0, n = 0
  for (let y = Math.max(0, Math.round(cy) - radius); y <= Math.min(height - 1, Math.round(cy) + radius); y++) {
    for (let x = Math.max(0, Math.round(cx) - radius); x <= Math.min(width - 1, Math.round(cx) + radius); x++) {
      const i = (y * width + x) * 4
      if (data[i + 3] < 128) continue
      r += data[i]; g += data[i + 1]; b += data[i + 2]; n++
    }
  }
  return n ? rgbToHex(r / n, g / n, b / n) : null
}

/**
 * The main colours of the clothing in a photo. See-through pixels are ignored. When the photo still has a
 * plain backdrop (found from its edges), pixels that look like the backdrop are ignored as well, and the
 * outer margin is skipped. Colours are grouped with k-means in Lab space, then merged when they share a name.
 */
export function dominantColors(data: Uint8ClampedArray, width: number, height: number, count = 4): FoundColor[] {
  const step = Math.max(1, Math.floor(Math.sqrt((width * height) / 9000)))
  const edge: number[][] = [[], [], []]
  let ringTotal = 0
  const ring = (x: number, y: number) => { ringTotal++; const i = (y * width + x) * 4; if (data[i + 3] >= 128) { edge[0].push(data[i]); edge[1].push(data[i + 1]); edge[2].push(data[i + 2]) } }
  for (let x = 0; x < width; x += step) { ring(x, 0); ring(x, height - 1) }
  for (let y = 0; y < height; y += step) { ring(0, y); ring(width - 1, y) }
  let backdrop: Lab | null = null
  // A backdrop only counts when the photo's edge is solid; a cut-out with see-through edges has none.
  if (edge[0].length > 8 && edge[0].length >= ringTotal * 0.9) {
    const bg: Rgb = [median(edge[0]), median(edge[1]), median(edge[2])]
    const bgLab = rgbToLab(bg)
    const plain = edge[0].filter((_, i) => deltaE(rgbToLab([edge[0][i], edge[1][i], edge[2][i]]), bgLab) < 14).length / edge[0].length
    if (plain >= 0.8) backdrop = bgLab
  }
  const mx = Math.floor(width * 0.06), my = Math.floor(height * 0.06)
  const points: Lab[] = []
  for (let y = my; y < height - my; y += step) {
    for (let x = mx; x < width - mx; x += step) {
      const i = (y * width + x) * 4
      if (data[i + 3] < 128) continue
      const lab = rgbToLab([data[i], data[i + 1], data[i + 2]])
      if (backdrop && deltaE(lab, backdrop) < 16) continue
      points.push(lab)
    }
  }
  if (points.length < 20) return []

  // k-means with deterministic farthest-point starting centres.
  const k = Math.min(Math.max(count + 2, 4), 7)
  const centres: Lab[] = [points[Math.floor(points.length / 2)]]
  while (centres.length < k) {
    let far = points[0], farD = -1
    for (const p of points) { const d = Math.min(...centres.map((c) => deltaE(p, c))); if (d > farD) { farD = d; far = p } }
    if (farD < 4) break
    centres.push(far)
  }
  const owner = new Int32Array(points.length)
  for (let round = 0; round < 8; round++) {
    const sum = centres.map(() => [0, 0, 0, 0])
    points.forEach((p, i) => {
      let b = 0, bd = Infinity
      centres.forEach((c, j) => { const d = deltaE(p, c); if (d < bd) { bd = d; b = j } })
      owner[i] = b; sum[b][0] += p[0]; sum[b][1] += p[1]; sum[b][2] += p[2]; sum[b][3]++
    })
    sum.forEach((s, j) => { if (s[3]) centres[j] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]] })
  }
  const sizes = centres.map(() => 0)
  owner.forEach((o) => sizes[o]++)

  const labToHex = (l: Lab) => {
    // Invert Lab by finding the nearest of a few refinements around the centre's own closest RGB.
    const y = (l[0] + 16) / 116, x = l[1] / 500 + y, z = y - l[2] / 200
    const finv = (t: number) => (t ** 3 > 216 / 24389 ? t ** 3 : (116 * t - 16) / (24389 / 27))
    const X = finv(x) * 0.95047, Y = finv(y), Z = finv(z) * 1.08883
    const toS = (c: number) => { const v = Math.max(0, Math.min(1, c)); return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055) }
    return rgbToHex(toS(X * 3.2404542 - Y * 1.5371385 - Z * 0.4985314), toS(-X * 0.969266 + Y * 1.8760108 + Z * 0.041556), toS(X * 0.0556434 - Y * 0.2040259 + Z * 1.0572252))
  }
  const merged = new Map<string, FoundColor>()
  centres.map((c, j) => ({ hex: labToHex(c), n: sizes[j] })).sort((a, b) => b.n - a.n).forEach(({ hex, n }) => {
    if (!n) return
    const key = nearestNamed(hex).name
    const prev = merged.get(key)
    if (prev) prev.share += n / points.length; else merged.set(key, { hex, share: n / points.length })
  })
  return [...merged.values()].filter((c) => c.share >= 0.04).slice(0, count)
}
