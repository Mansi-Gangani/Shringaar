import { Eye, RotateCcw, Save, X } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { PageHeader } from '@/components/common/states'
import { CanvasPreview } from '@/components/outfit-studio/CanvasPreview'
import { ItemPicker } from '@/components/outfit-studio/ItemPicker'
import { SaveOutfitDialog } from '@/components/outfit-studio/SaveOutfitDialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Modal } from '@/components/ui/dialog'
import { SLOTS, SLOT_LABELS, slotFor } from '@/constants/mannequin'
import { equip, placementsToSelection, selectionToPlacements, type SlotSelection } from '@/features/outfit-studio/composition'
import { renderMannequin } from '@/features/outfit-studio/render'
import { useUnsavedGuard } from '@/features/outfit-studio/useUnsavedGuard'
import { useAction } from '@/hooks/queries'
import type { OutfitMeta } from '@/schemas'
import { saveOutfit } from '@/services/outfit.service'
import { useUserId } from '@/store/auth.store'
import type { OutfitWithItems, WardrobeItem } from '@/types'
import { canvasToBlob } from '@/utils/image'
import { EditorGate } from './EditorGate'

const BACKGROUND = '#ffffff'
const signatureOf = (s: SlotSelection, items: Map<string, WardrobeItem>) =>
  Object.entries(s).sort().map(([slot, id]) => `${slot}:${id}:${items.get(id!)?.updated_at}`).join(',') || 'empty'

function Editor({ items, outfit }: { items: WardrobeItem[]; outfit: OutfitWithItems | null }) {
  const uid = useUserId()
  const navigate = useNavigate()
  const byId = new Map(items.map((i) => [i.id, i]))
  const [initial] = useState<SlotSelection>(() => (outfit ? placementsToSelection(outfit.items) : {}))
  const [selection, setSelection] = useState(initial)
  const [preview, setPreview] = useState(false)
  const [saving, setSaving] = useState(false)
  const equipped = Object.values(selection)
  const signature = signatureOf(selection, byId)
  const release = useUnsavedGuard(signature !== signatureOf(initial, byId))

  const save = useAction(async (meta: OutfitMeta) => {
    const canvas = await renderMannequin(selection, byId, BACKGROUND)
    return saveOutfit(uid, {
      id: outfit?.id ?? null, title: meta.title, occasion: meta.occasion || null, mode: 'mannequin', background: BACKGROUND,
      items: selectionToPlacements(selection), preview: await canvasToBlob(canvas), previousPreview: outfit?.preview_image_url ?? null,
    })
  }, { success: 'Outfit saved', refresh: ['outfits'], onDone: (id) => { release(); navigate(`/app/outfits/${id}`) } })

  const pick = (item: WardrobeItem) => {
    const slot = slotFor(item.category, item.subcategory)
    if (selection[slot] === item.id) setSelection((s) => { const n = { ...s }; delete n[slot]; return n })
    else setSelection((s) => equip(s, item))
  }
  const canvas = <CanvasPreview signature={signature} render={() => renderMannequin(selection, byId, BACKGROUND)} alt="Mannequin wearing the selected items" className="aspect-[1/2] border border-border" />
  const incompatible = items.filter((i) => !i.mannequin_asset_url).length

  return (
    <>
      <PageHeader title={outfit ? `Editing: ${outfit.title}` : 'Virtual Mannequin Editor'} description="An illustrated preview. It does not show real fit."
        actions={<>
          <Button variant="outline" disabled={!equipped.length} onClick={() => setPreview(true)}><Eye />Preview</Button>
          <Button variant="outline" onClick={() => setSelection(initial)}><RotateCcw />Reset</Button>
          <Button disabled={!equipped.length} onClick={() => setSaving(true)}><Save />Save outfit</Button>
        </>} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <div className="space-y-3">
          <div className="mx-auto max-w-xs">{canvas}</div>
          <Card>
            <h2 className="mb-2 font-semibold">Garment slots</h2>
            <ul className="divide-y divide-border">
              {SLOTS.map((slot) => {
                const item = selection[slot] ? byId.get(selection[slot]!) : undefined
                return (
                  <li key={slot} className="flex min-h-11 items-center gap-2 text-sm">
                    <span className="w-24 shrink-0 text-muted">{SLOT_LABELS[slot]}</span>
                    <span className="min-w-0 flex-1 truncate">{item?.name ?? '—'}{item && !item.mannequin_asset_url && <em className="text-warning"> (no mannequin asset)</em>}</span>
                    {item && <Button variant="ghost" size="icon" aria-label={`Remove ${item.name}`} onClick={() => pick(item)}><X /></Button>}
                  </li>
                )
              })}
            </ul>
          </Card>
        </div>
        <div className="min-w-0 space-y-3">
          {incompatible > 0 && <p className="rounded-xl bg-accent-soft p-3 text-sm">{incompatible} item(s) cannot be visualised here because they have no mannequin asset. Edit an item to add one, or use the flat-lay builder.</p>}
          <ItemPicker title="Tap to add, replace or remove" items={items} selectedIds={new Set(equipped as string[])} onPick={pick}
            unavailable={(i) => (i.mannequin_asset_url ? null : 'No mannequin asset')} />
        </div>
      </div>
      <Modal open={preview} onClose={() => setPreview(false)} title="Outfit preview"><div className="mx-auto max-w-64">{canvas}</div></Modal>
      <SaveOutfitDialog open={saving} onClose={() => setSaving(false)} saving={save.isPending}
        defaults={{ title: outfit?.title ?? '', occasion: outfit?.occasion ?? '' }}
        onSave={(m) => { if (!equipped.length) return void toast.error('Add at least one item.'); save.mutate(m) }} />
    </>
  )
}
export const MannequinPage = () => <EditorGate mode="mannequin">{(items, outfit) => <Editor items={items} outfit={outfit} />}</EditorGate>
