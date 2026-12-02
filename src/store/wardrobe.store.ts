import { create } from 'zustand'
import type { WardrobeFilters } from '@/services/wardrobe.service'

export const DEFAULT_FILTERS: WardrobeFilters = { search: '', category: '', subcategory: '', color: '', occasion: '', season: '', sort: 'newest' }
interface State {
  filters: WardrobeFilters; view: 'grid' | 'list'
  setFilters: (f: Partial<WardrobeFilters>) => void; reset: () => void; setView: (v: 'grid' | 'list') => void
}
export const useWardrobeUi = create<State>((set) => ({
  filters: DEFAULT_FILTERS,
  view: 'grid',
  setFilters: (f) => set((s) => ({ filters: { ...s.filters, ...f, ...(f.category !== undefined ? { subcategory: '' } : {}) } })),
  reset: () => set({ filters: DEFAULT_FILTERS }),
  setView: (view) => set({ view }),
}))
