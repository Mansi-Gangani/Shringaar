import { ArrowDownToLine, ArrowUpToLine, Eraser, Eye, Minus, Plus, Redo2, Replace, RotateCcw, RotateCw, Save, Trash2, Undo2 } from 'lucide-react'
import { useEffect, useId, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { PageHeader, PageLoader } from '@/components/common/states'
import { CanvasPreview } from '@/components/outfit-studio/CanvasPreview'
import { FlatlayCanvas } from '@/components/outfit-studio/FlatlayCanvas'
import { ItemPicker } from '@/components/outfit-studio/ItemPicker'
import { SaveOutfitDialog } from '@/components/outfit-studio/SaveOutfitDialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Modal } from '@/components/ui/dialog'
import { addPlacement, BACKGROUNDS, clampPlacement, MAX_ITEMS, moveLayer, reindex } from '@/features/outfit-studio/composition'
import { renderFlatlay } from '@/features/outfit-studio/render'
import { useUnsavedGuard } from '@/features/outfit-studio/useUnsavedGuard'
import { useAction } from '@/hooks/queries'
import type { OutfitMeta } from '@/schemas'
import { saveOutfit } from '@/services/outfit.service'
import { useUserId } from '@/store/auth.store'
import { useFlatlay, type Composition } from '@/store/outfit.store'
import type { OutfitWithItems, Placement, WardrobeItem } from '@/types'
import { cn } from '@/utils/cn'
import { canvasToBlob } from '@/utils/image'
import { EditorGate } from './EditorGate'

const toComposition = (o: OutfitWithItems | null): Composition => o
  ? { background: o.background, items: reindex(o.items.map(({ wardrobe_item_id, slot, position_x, position_y, scale, rotation, z_index }) => ({ wardrobe_item_id, slot, position_x, position_y, scale, rotation, z_index }))) }
  : { background: '#ffffff', items: [] }

const Tool = ({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) => (
  <Button variant="outline" size="icon" aria-label={label} title={label} disabled={disabled} onClick={onClick}>{children}</Button>
)

function Editor({ items, outfit }: { items: WardrobeItem[]; outfit: OutfitWithItems | null }) {
  const uid = useUserId()
  const navigate = useNavigate()
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items])
  const { present, initial, past, future, selected, load, commit, select, undo, redo } = useFlatlay()
  const [replacing, setReplacing] = useState(false)
  const [preview, setPreview] = useState(false)
  const [saving, setSaving] = useState(false)
  const instance = useId()
  const loaded = useFlatlay((s) => s.owner === instance)
  useEffect(() => { load(toComposition(outfit), instance) },
    // Load once per editor instance; background refetches must not overwrite edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [instance])
  const dirty = loaded && JSON.stringify(present) !== JSON.stringify(initial)
  const release = useUnsavedGuard(dirty)
  const current = selected === null ? undefined : present.items[selected]

  const setItems = (next: Placement[], sel?: number | null) => commit({ ...present, items: next }, sel)
  const update = (i: number, p: Placement) => setItems(present.items.map((x, j) => (j === i ? clampPlacement(p) : x)))
  const change = (patch: (p: Placement) => Partial<Placement>) => { if (current) update(selected!, { ...current, ...patch(current) }) }
  const removeSelected = () => { if (current) setItems(reindex(present.items.filter((_, i) => i !== selected)), null) }
  const layer = (d: 1 | -1) => {
    if (!current) return
    const next = moveLayer(present.items, selected!, d)
    if (next !== present.items) setItems(next, selected! + d)
  }
  const pick = (item: WardrobeItem) => {
    if (replacing && current) {
      update(selected!, { ...current, wardrobe_item_id: item.id })
      setReplacing(false)
    } else if (present.items.length >= MAX_ITEMS) toast.error(`A composition can hold up to ${MAX_ITEMS} items.`)
    else setItems(addPlacement(present.items, item.id), present.items.length)
  }
  const onKey = (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return }
    if (!current) return
    const step = e.shiftKey ? 0.05 : 0.01
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
    if (moves[e.key]) { e.preventDefault(); change((p) => ({ position_x: p.position_x + moves[e.key][0], position_y: p.position_y + moves[e.key][1] })) }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeSelected() }
  }

  const save = useAction(async (meta: OutfitMeta) => {
    const canvas = await renderFlatlay(present.items, byId, present.background)
    return saveOutfit(uid, {
      id: outfit?.id ?? null, title: meta.title, occasion: meta.occasion || null, mode: 'flatlay', background: present.background,
      items: present.items, preview: await canvasToBlob(canvas), previousPreview: outfit?.preview_image_url ?? null,
    })
  }, { success: 'Outfit saved', refresh: ['outfits'], onDone: (id) => { release(); navigate(`/app/outfits/${id}`) } })

  const empty = present.items.length === 0
  if (!loaded) return <PageLoader />
  return (
    <>
      <PageHeader title={outfit ? `Editing: ${outfit.title}` : 'Flat-Lay Outfit Builder'} description="Tap an item to add it, then drag, resize or rotate it."
        actions={<>
          <Button variant="outline" disabled={empty} onClick={() => setPreview(true)}><Eye />Preview</Button>
          <Button disabled={empty} onClick={() => setSaving(true)}><Save />Save outfit</Button>
        </>} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,32rem)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          <div role="toolbar" aria-label="Canvas history" className="flex flex-wrap gap-2">
            <Tool label="Undo" disabled={!past.length} onClick={undo}><Undo2 /></Tool>
            <Tool label="Redo" disabled={!future.length} onClick={redo}><Redo2 /></Tool>
            <Button variant="outline" size="sm" className="h-10" disabled={!dirty} onClick={() => commit(initial, null)}><RotateCcw />Reset</Button>
            <Button variant="outline" size="sm" className="h-10" disabled={empty} onClick={() => setItems([], null)}><Eraser />Clear</Button>
          </div>
          <div tabIndex={0} onKeyDown={onKey} aria-label="Outfit canvas. With an item selected, arrow keys move it and Delete removes it." className="mx-auto max-w-lg rounded-xl">
            <FlatlayCanvas placements={present.items} items={byId} background={present.background} selected={selected} onSelect={(i) => { select(i); setReplacing(false) }} onChange={update} />
          </div>
          <div role="toolbar" aria-label="Selected item" className="flex flex-wrap gap-2">
            <Tool label="Smaller" disabled={!current} onClick={() => change((p) => ({ scale: p.scale / 1.1 }))}><Minus /></Tool>
            <Tool label="Larger" disabled={!current} onClick={() => change((p) => ({ scale: p.scale * 1.1 }))}><Plus /></Tool>
            <Tool label="Rotate left" disabled={!current} onClick={() => change((p) => ({ rotation: p.rotation - 15 }))}><RotateCcw /></Tool>
            <Tool label="Rotate right" disabled={!current} onClick={() => change((p) => ({ rotation: p.rotation + 15 }))}><RotateCw /></Tool>
            <Tool label="Bring forward" disabled={!current || selected === present.items.length - 1} onClick={() => layer(1)}><ArrowUpToLine /></Tool>
            <Tool label="Send backward" disabled={!current || selected === 0} onClick={() => layer(-1)}><ArrowDownToLine /></Tool>
            <Button variant="outline" size="sm" className={cn('h-10', replacing && 'border-accent bg-accent-soft')} aria-pressed={replacing} disabled={!current} onClick={() => setReplacing(!replacing)}><Replace />Replace</Button>
            <Tool label="Remove item" disabled={!current} onClick={removeSelected}><Trash2 /></Tool>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Background</legend>
            <div className="flex flex-wrap items-center gap-2">
              {BACKGROUNDS.map((c) => <button key={c} type="button" aria-label={`Background ${c}`} aria-pressed={present.background === c} onClick={() => commit({ ...present, background: c })}
                className={cn('size-9 rounded-full border border-black/20 dark:border-white/30', present.background === c && 'ring-2 ring-ring ring-offset-2 ring-offset-bg')} style={{ background: c }} />)}
              <input type="color" aria-label="Custom background colour" value={present.background} onChange={(e) => commit({ ...present, background: e.target.value })} className="size-9 cursor-pointer rounded-lg border border-border bg-card p-0.5" />
            </div>
          </fieldset>
        </div>
        <div className="min-w-0 space-y-4">
          <ItemPicker title={replacing ? 'Choose the replacement' : 'Your wardrobe'} items={items} onPick={pick} selectedIds={new Set(present.items.map((p) => p.wardrobe_item_id))} />
          {!empty && (
            <Card>
              <h2 className="mb-2 font-semibold">Layers (front first)</h2>
              <ol className="space-y-1">
                {present.items.map((p, i) => (
                  <li key={`${i}-${p.wardrobe_item_id}`}>
                    <button type="button" aria-pressed={selected === i} onClick={() => select(i)} className={cn('w-full truncate rounded-lg px-3 py-2 text-left text-sm', selected === i ? 'bg-accent-soft font-semibold' : 'hover:bg-input')}>
                      {byId.get(p.wardrobe_item_id)?.name ?? 'Removed item'}
                    </button>
                  </li>
                )).reverse()}
              </ol>
            </Card>
          )}
        </div>
      </div>
      <Modal open={preview} onClose={() => setPreview(false)} title="Outfit preview">
        <CanvasPreview signature={JSON.stringify(present)} render={() => renderFlatlay(present.items, byId, present.background)} alt="Preview of your composition" />
      </Modal>
      <SaveOutfitDialog open={saving} onClose={() => setSaving(false)} saving={save.isPending} defaults={{ title: outfit?.title ?? '', occasion: outfit?.occasion ?? '' }} onSave={(m) => save.mutate(m)} />
    </>
  )
}
export const FlatlayPage = () => <EditorGate mode="flatlay">{(items, outfit) => <Editor items={items} outfit={outfit} />}</EditorGate>
