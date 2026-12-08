import { z } from 'zod'
import { COLOR_KEYS } from '@/constants/colors'
import { CATEGORIES, CATEGORY_KEYS, OCCASIONS, SEASONS, type Category } from '@/constants/wardrobe'

const email = z.string().trim().min(1, 'Enter your email').email('Enter a valid email address')
const passwordRule = z.string().min(8, 'Use at least 8 characters').max(72, 'Use at most 72 characters')
  .regex(/[A-Za-z]/, 'Include a letter').regex(/\d/, 'Include a number')

export const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password') })
export const registerSchema = z.object({
  fullName: z.string().trim().min(1, 'Enter your name').max(80),
  email, password: passwordRule, confirm: z.string(),
  styleCategory: z.enum(['', 'male', 'female', 'any']),
}).refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match' })
export const emailSchema = z.object({ email })
export const newPasswordSchema = z.object({ password: passwordRule, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match' })

export const wardrobeItemSchema = z.object({
  name: z.string().trim().min(1, 'Name this item').max(80),
  category: z.enum(CATEGORY_KEYS as [Category, ...Category[]], { message: 'Choose a category' }),
  subcategory: z.string().min(1, 'Choose a subcategory'),
  primary_color: z.enum(COLOR_KEYS as [string, ...string[]], { message: 'Choose a primary colour' }),
  secondary_color: z.string(),
  primary_color_name: z.string().max(40),
  primary_color_hex: z.string().regex(/^#[0-9a-f]{6}$/, 'Choose a primary colour'),
  secondary_color_name: z.string().max(40),
  secondary_color_hex: z.string().regex(/^(#[0-9a-f]{6})?$/),
  occasions: z.array(z.enum(OCCASIONS)),
  seasons: z.array(z.enum(SEASONS)),
  description: z.string().max(500, 'Keep the description under 500 characters'),
  variant: z.string().max(60, 'Keep this under 60 characters'),
  fabric: z.string().max(60, 'Keep this under 60 characters'),
  craft: z.string().max(60, 'Keep this under 60 characters'),
  fit: z.string().max(60, 'Keep this under 60 characters'),
  pattern: z.string().max(60, 'Keep this under 60 characters'),
  style_tags: z.array(z.string().max(40)).max(8, 'Choose up to 8 styles'),
}).refine((v) => v.subcategory in CATEGORIES[v.category].subs, { path: ['subcategory'], message: 'Choose a subcategory' })
export type WardrobeItemValues = z.infer<typeof wardrobeItemSchema>

export const outfitMetaSchema = z.object({
  title: z.string().trim().min(1, 'Give the outfit a title').max(80),
  occasion: z.union([z.enum(OCCASIONS), z.literal('')]),
})
export type OutfitMeta = z.infer<typeof outfitMetaSchema>
export const profileSchema = z.object({
  full_name: z.string().trim().min(1, 'Enter your name').max(80),
  preferred_style: z.string().max(300, 'Keep this under 300 characters'),
  style_category: z.enum(['', 'male', 'female', 'any']),
})
export const colourProfileSchema = z.object({
  skin_tone: z.number().int().min(1).max(8),
  undertone: z.enum(['warm', 'cool', 'neutral', 'olive']),
})
export const plannerSchema = z.object({
  outfit_id: z.string().min(1, 'Choose an outfit'),
  planned_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date'),
  note: z.string().max(280, 'Keep notes under 280 characters'),
})

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024
export function validateImageFile(file: { type: string; size: number }, maxBytes = MAX_UPLOAD_BYTES): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return 'Only JPG, PNG and WEBP images are supported.'
  if (file.size === 0) return 'This file is empty.'
  if (file.size > maxBytes) return `Image must be ${Math.round(maxBytes / 1048576)} MB or smaller.`
  return null
}
