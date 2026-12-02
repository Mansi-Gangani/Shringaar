import { useSearchParams } from 'react-router'
import { useAllItems, useOutfit } from '@/hooks/queries'
import type { EditorMode } from '@/types'

/** Loads the wardrobe and, when editing, the saved outfit. */
export function useEditorData(mode: EditorMode) {
  const id = useSearchParams()[0].get('outfit')
  const items = useAllItems()
  const outfit = useOutfit(id)
  const error = items.error ?? outfit.error
  const loading = !items.data || (!!id && outfit.data === undefined)
  const missing = !!id && (outfit.data === null || (!!outfit.data && outfit.data.mode !== mode))
  return {
    id, items: items.data, outfit: id ? outfit.data : null, error, loading, missing,
    retry: () => { void items.refetch(); if (id) void outfit.refetch() },
  }
}
