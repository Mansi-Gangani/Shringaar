import { create } from 'zustand'
import { todayISO } from '@/utils/date'

export const usePlannerUi = create<{ anchor: string; view: 'week' | 'month'; set: (v: { anchor?: string; view?: 'week' | 'month' }) => void }>((set) => ({
  anchor: todayISO(), view: 'week', set: (v) => set(v),
}))
