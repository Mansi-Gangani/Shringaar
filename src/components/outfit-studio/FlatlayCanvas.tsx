import type Konva from 'konva'
import { useEffect, useRef, useState } from 'react'
import { Image as KImage, Layer, Rect, Stage, Transformer } from 'react-konva'
import { CANVAS_RATIO, fromPixels, toPixels } from '@/features/outfit-studio/composition'
import { itemImage } from '@/features/outfit-studio/render'
import type { Placement, WardrobeItem } from '@/types'

/** Loads each item's photo once; `null` marks a photo that failed to load. */
function useItemImages(placements: Placement[], items: Map<string, WardrobeItem>) {
  const [images, setImages] = useState<Record<string, HTMLImageElement | null>>({})
  const ids = [...new Set(placements.map((p) => p.wardrobe_item_id))].sort().join(',')
  useEffect(() => {
    let live = true
    for (const id of ids ? ids.split(',') : []) {
      const item = items.get(id)
      if (!item) continue
      itemImage(item)
        .then((img) => live && setImages((m) => (m[id] === img ? m : { ...m, [id]: img })))
        .catch(() => live && setImages((m) => ({ ...m, [id]: null })))
    }
    return () => { live = false }
  }, [ids, items])
  return images
}

export function FlatlayCanvas({ placements, items, background, selected, onSelect, onChange }: {
  placements: Placement[]; items: Map<string, WardrobeItem>; background: string; selected: number | null
  onSelect: (i: number | null) => void; onChange: (i: number, p: Placement) => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const nodes = useRef(new Map<number, Konva.Image>())
  const transformer = useRef<Konva.Transformer>(null)
  const [width, setWidth] = useState(0)
  const images = useItemImages(placements, items)

  useEffect(() => {
    const el = host.current!
    const observer = new ResizeObserver(() => setWidth(Math.floor(el.clientWidth)))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    const node = selected === null ? undefined : nodes.current.get(selected)
    transformer.current?.nodes(node ? [node] : [])
  })
  const failed = placements.filter((p) => images[p.wardrobe_item_id] === null)

  return (
    <div>
      <div ref={host} className="w-full touch-none overflow-hidden rounded-xl border border-border" style={{ aspectRatio: `1 / ${CANVAS_RATIO}` }} data-testid="flatlay-canvas">
        {width > 0 && (
          <Stage width={width} height={width * CANVAS_RATIO} onMouseDown={(e) => { if (e.target.name() === 'background') onSelect(null) }} onTouchStart={(e) => { if (e.target.name() === 'background') onSelect(null) }}>
            <Layer>
              <Rect name="background" width={width} height={width * CANVAS_RATIO} fill={background} />
              {placements.map((p, i) => {
                const img = images[p.wardrobe_item_id]
                if (!img) return null
                const box = toPixels(p, width, img.naturalHeight / img.naturalWidth)
                return (
                  <KImage key={`${i}-${p.wardrobe_item_id}`} image={img} x={box.x} y={box.y} width={box.width} height={box.height}
                    offsetX={box.width / 2} offsetY={box.height / 2} rotation={box.rotation} draggable
                    ref={(n) => { if (n) nodes.current.set(i, n); else nodes.current.delete(i) }}
                    onMouseDown={() => onSelect(i)} onTouchStart={() => onSelect(i)}
                    onDragEnd={(e) => onChange(i, fromPixels(p, { x: e.target.x(), y: e.target.y(), width: box.width, rotation: box.rotation }, width))}
                    onTransformEnd={(e) => {
                      const n = e.target
                      const next = { x: n.x(), y: n.y(), width: Math.abs(n.width() * n.scaleX()), rotation: n.rotation() }
                      n.scale({ x: 1, y: 1 })
                      onChange(i, fromPixels(p, next, width))
                    }} />
                )
              })}
              <Transformer ref={transformer} keepRatio flipEnabled={false} anchorSize={14} rotateAnchorOffset={28}
                enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']} borderStroke="#1f3a56" anchorStroke="#1f3a56" anchorCornerRadius={4}
                boundBoxFunc={(oldBox, box) => (Math.abs(box.width) < 24 ? oldBox : box)} />
            </Layer>
          </Stage>
        )}
      </div>
      {failed.length > 0 && <p role="alert" className="mt-2 text-sm text-error">Photo unavailable for: {failed.map((p) => items.get(p.wardrobe_item_id)?.name).join(', ')}.</p>}
    </div>
  )
}
