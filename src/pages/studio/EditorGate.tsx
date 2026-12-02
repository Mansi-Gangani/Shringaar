import { SearchX } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { EmptyState, ErrorState, PageLoader } from '@/components/common/states'
import { Button } from '@/components/ui/button'
import type { EditorMode, OutfitWithItems, WardrobeItem } from '@/types'
import { useEditorData } from './useEditorData'

export function EditorGate({ mode, children }: { mode: EditorMode; children: (items: WardrobeItem[], outfit: OutfitWithItems | null) => ReactNode }) {
  const d = useEditorData(mode)
  if (d.error && d.loading) return <ErrorState error={d.error} onRetry={d.retry} />
  if (d.missing) return <EmptyState icon={SearchX} title="Outfit not found" message="It may have been deleted, or it belongs to the other editor." action={<Button asChild><Link to="/app/outfits">Saved outfits</Link></Button>} />
  if (d.loading) return <PageLoader />
  return <div key={d.id ?? 'new'}>{children(d.items!, d.outfit ?? null)}</div>
}
