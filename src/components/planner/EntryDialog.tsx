import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/dialog'
import { Field, Input, Select, Textarea } from '@/components/ui/field'
import { useAction } from '@/hooks/queries'
import { plannerSchema } from '@/schemas'
import { saveEntry, type EntryInput } from '@/services/planner.service'
import { useUserId } from '@/store/auth.store'
import type { Outfit } from '@/types'

export function EntryDialog({ outfits, initial, onClose }: { outfits: Outfit[]; initial: EntryInput; onClose: () => void }) {
  const uid = useUserId()
  const form = useForm<EntryInput>({ resolver: zodResolver(plannerSchema), defaultValues: initial })
  const save = useAction((v: EntryInput) => saveEntry(uid, { ...v, id: initial.id }), { success: 'Plan saved', refresh: ['planner'], onDone: onClose })
  const { errors } = form.formState
  return (
    <Modal open onClose={onClose} title={initial.id ? 'Edit planned outfit' : 'Plan an outfit'}>
      <form noValidate className="space-y-4" onSubmit={form.handleSubmit((v) => save.mutate(v))}>
        <Field label="Outfit" error={errors.outfit_id?.message}>
          <Select {...form.register('outfit_id')}><option value="">Choose…</option>{outfits.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}</Select>
        </Field>
        <Field label="Date" error={errors.planned_date?.message}><Input type="date" {...form.register('planned_date')} /></Field>
        <Field label="Note (optional)" error={errors.note?.message}><Textarea maxLength={280} {...form.register('note')} /></Field>
        <Button type="submit" className="w-full" loading={save.isPending}>Save plan</Button>
      </form>
    </Modal>
  )
}
