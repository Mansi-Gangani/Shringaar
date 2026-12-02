export type Tone = 'neutral' | 'warm' | 'cool'
interface ColorInfo { label: string; hex: string; tone: Tone; /** Position on the painter's (RYB) wheel */ hue?: number; family?: string }

/** Keys must match the database `valid_colors` constraint. */
export const COLORS = {
  black: { label: 'Black', hex: '#1b1b1b', tone: 'neutral' },
  white: { label: 'White', hex: '#fafafa', tone: 'neutral' },
  grey: { label: 'Grey', hex: '#8d8d8d', tone: 'neutral' },
  beige: { label: 'Beige', hex: '#d8c3a5', tone: 'neutral' },
  cream: { label: 'Cream', hex: '#f4ead5', tone: 'neutral' },
  brown: { label: 'Brown', hex: '#7a5136', tone: 'neutral' },
  navy: { label: 'Navy', hex: '#1f3a56', tone: 'neutral' },
  blue: { label: 'Blue', hex: '#3f76c4', tone: 'cool', hue: 240, family: 'blue' },
  teal: { label: 'Teal', hex: '#1f8a86', tone: 'cool', hue: 210, family: 'teal' },
  green: { label: 'Green', hex: '#3f8f55', tone: 'cool', hue: 180, family: 'green' },
  olive: { label: 'Olive', hex: '#7d7c3a', tone: 'warm', hue: 150, family: 'green' },
  yellow: { label: 'Yellow', hex: '#f2d14b', tone: 'warm', hue: 120, family: 'yellow' },
  mustard: { label: 'Mustard', hex: '#c9972c', tone: 'warm', hue: 90, family: 'yellow' },
  orange: { label: 'Orange', hex: '#e57a2e', tone: 'warm', hue: 60, family: 'orange' },
  red: { label: 'Red', hex: '#c5332f', tone: 'warm', hue: 0, family: 'red' },
  maroon: { label: 'Maroon', hex: '#7b1f33', tone: 'warm', hue: 345, family: 'red' },
  pink: { label: 'Pink', hex: '#e58aa8', tone: 'warm', hue: 330, family: 'red' },
  purple: { label: 'Purple', hex: '#7a4fa0', tone: 'cool', hue: 300, family: 'purple' },
  gold: { label: 'Gold', hex: '#c9a54e', tone: 'warm', hue: 90, family: 'yellow' },
  silver: { label: 'Silver', hex: '#c3c6ca', tone: 'neutral' },
} satisfies Record<string, ColorInfo>

export type ColorKey = keyof typeof COLORS
export const COLOR_KEYS = Object.keys(COLORS) as ColorKey[]
export const colorInfo = (k: ColorKey): ColorInfo => COLORS[k]
