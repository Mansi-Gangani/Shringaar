import { create } from 'zustand'
import type { Placement } from '@/types'

export interface Composition { items: Placement[]; background: string }
interface State {
  initial: Composition; present: Composition; past: Composition[]; future: Composition[]; selected: number | null
  /** Which editor instance loaded the current composition. */
  owner: string
  load: (c: Composition, owner?: string) => void
  commit: (c: Composition, selected?: number | null) => void
  select: (i: number | null) => void
  undo: () => void; redo: () => void
}
const EMPTY: Composition = { items: [], background: '#ffffff' }
const LIMIT = 50

/** Keeps the selection through undo/redo only while its index still holds the same item. */
const keep = (from: Composition, to: Composition, i: number | null) =>
  i !== null && to.items[i]?.wardrobe_item_id === from.items[i]?.wardrobe_item_id ? i : null

/** Flat-lay editor state with undo/redo history. */
export const useFlatlay = create<State>((set) => ({
  initial: EMPTY, present: EMPTY, past: [], future: [], selected: null, owner: '',
  load: (c, owner = '') => set({ initial: c, present: c, past: [], future: [], selected: null, owner }),
  commit: (c, selected) => set((s) => ({
    present: c, past: [...s.past, s.present].slice(-LIMIT), future: [],
    selected: selected === undefined ? s.selected : selected,
  })),
  select: (selected) => set({ selected }),
  undo: () => set((s) => (s.past.length ? { present: s.past[s.past.length - 1], past: s.past.slice(0, -1), future: [s.present, ...s.future], selected: keep(s.present, s.past[s.past.length - 1], s.selected) } : s)),
  redo: () => set((s) => (s.future.length ? { present: s.future[0], future: s.future.slice(1), past: [...s.past, s.present], selected: keep(s.present, s.future[0], s.selected) } : s)),
}))
