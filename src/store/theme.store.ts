import { create } from 'zustand'
import type { ThemeMode } from '@/types'

const KEY = 'shringaar-theme'
const read = (): ThemeMode => {
  try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'system' } catch { return 'system' }
}
const media = window.matchMedia('(prefers-color-scheme: dark)')
const apply = (t: ThemeMode) => document.documentElement.classList.toggle('dark', t === 'dark' || (t === 'system' && media.matches))

export const useTheme = create<{ theme: ThemeMode; setTheme: (t: ThemeMode) => void }>((set) => ({
  theme: read(),
  setTheme: (theme) => {
    try { localStorage.setItem(KEY, theme) } catch { /* storage unavailable */ }
    apply(theme)
    set({ theme })
  },
}))
media.addEventListener('change', () => apply(useTheme.getState().theme))
apply(read())
