import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/dialog'
import { Field, Input, Select } from '@/components/ui/field'
import { OCCASIONS, titleCase } from '@/constants/wardrobe'
import { outfitMetaSchema, type OutfitMeta } from '@/schemas'

export function SaveOutfitDialog({ open, onClose, defaults, saving, onSave }: {
  open: boolean; onClose: () => void; defaults: OutfitMeta; saving: boolean; onSave: (v: OutfitMeta) => void
}) {
  const form = useForm<OutfitMeta>({ resolver: zodResolver(outfitMetaSchema), values: defaults, resetOptions: { keepDirtyValues: true } })
  return (
    <Modal open={open} onClose={onClose} title="Save outfit">
      <form noValidate className="space-y-4" onSubmit={form.handleSubmit(onSave)}>
        <Field label="Title" error={form.formState.errors.title?.message}><Input maxLength={80} {...form.register('title')} /></Field>
        <Field label="Occasion (optional)">
          <Select {...form.register('occasion')}><option value="">None</option>{OCCASIONS.map((o) => <option key={o} value={o}>{titleCase(o)}</option>)}</Select>
        </Field>
        <Button type="submit" className="w-full" loading={saving}>Save outfit</Button>
      </form>
    </Modal>
  )
}
