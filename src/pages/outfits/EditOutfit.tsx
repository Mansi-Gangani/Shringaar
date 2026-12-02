import { SearchX } from 'lucide-react'
import { Navigate, useParams } from 'react-router'
import { EmptyState, QueryView } from '@/components/common/states'
import { useOutfit } from '@/hooks/queries'

/** Opens the outfit in the editor that created it. */
export function EditOutfit() {
  const query = useOutfit(useParams().id!)
  return (
    <QueryView query={query}>{(o) => o ? <Navigate to={`/app/studio/${o.mode}?outfit=${o.id}`} replace /> : <EmptyState icon={SearchX} title="Outfit not found" message="It may have been deleted." />}</QueryView>
  )
}
