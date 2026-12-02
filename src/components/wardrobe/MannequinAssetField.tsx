import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Field, Input, Select } from '@/components/ui/field'
import { BUILTIN_TEMPLATES, MANNEQUIN_BASE, MANNEQUIN_FRAME } from '@/constants/mannequin'
import { checkMannequinAsset } from '@/utils/image'

export type AssetChoice = { kind: 'none' } | { kind: 'builtin' } | { kind: 'custom'; file: File | null }

export function MannequinAssetField({ subcategory, value, hasSavedCustom, onChange }: {
  subcategory: string; value: AssetChoice; hasSavedCustom: boolean; onChange: (v: AssetChoice) => void
}) {
  const [error, setError] = useState<string | null>(null)
  const template = BUILTIN_TEMPLATES[subcategory]
  return (
    <Card className="space-y-3">
      <Field label="Mannequin preview (optional)" hint="Your photo is never fitted onto the mannequin. Choose separate garment artwork to use this item there.">
        <Select value={value.kind} onChange={(e) => { setError(null); const k = e.target.value as AssetChoice['kind']; onChange(k === 'custom' ? { kind: k, file: null } : { kind: k }) }}>
          <option value="none">Not available on the mannequin</option>
          <option value="builtin" disabled={!template}>Generic illustrated template{template ? ', tinted with the primary colour' : ' (none for this subcategory)'}</option>
          <option value="custom">My own transparent PNG</option>
        </Select>
      </Field>
      {value.kind === 'custom' && (
        <Field label={hasSavedCustom ? 'Replace custom PNG' : 'Custom PNG'} error={error ?? undefined}
          hint={`Transparent PNG, exactly ${MANNEQUIN_FRAME.width} × ${MANNEQUIN_FRAME.height} px, drawn to line up with the mannequin.`}>
          <Input type="file" accept="image/png" className="py-2" onChange={async (e) => {
            const input = e.target
            const file = input.files?.[0]
            if (!file) return
            const problem = await checkMannequinAsset(file, MANNEQUIN_FRAME.width, MANNEQUIN_FRAME.height).catch(() => 'This file could not be read as an image.')
            setError(problem)
            if (problem) input.value = ''
            onChange({ kind: 'custom', file: problem ? null : file })
          }} />
        </Field>
      )}
      {value.kind === 'custom' && <a href={MANNEQUIN_BASE} download="shringaar-mannequin-template.png" className="text-sm font-semibold text-accent-text underline">Download the mannequin as a drawing guide</a>}
    </Card>
  )
}
