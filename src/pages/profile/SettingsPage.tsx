import { zodResolver } from '@hookform/resolvers/zod'
import { LogOut, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import type { z } from 'zod'
import { PageHeader } from '@/components/common/states'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Modal } from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/field'
import { useAction } from '@/hooks/queries'
import { newPasswordSchema } from '@/schemas'
import { signOut, updatePassword } from '@/services/auth.service'
import { deleteAccount } from '@/services/profile.service'
import { useAuth, useUserId } from '@/store/auth.store'
import { errorMessage } from '@/utils/errors'

export function SettingsPage() {
  const uid = useUserId()
  const email = useAuth((s) => s.session?.user.email)
  const form = useForm<z.infer<typeof newPasswordSchema>>({ resolver: zodResolver(newPasswordSchema), defaultValues: { password: '', confirm: '' } })
  const password = useAction((v: z.infer<typeof newPasswordSchema>) => updatePassword(v.password), { success: 'Password updated', refresh: [], onDone: () => form.reset() })
  const [deleting, setDeleting] = useState(false)
  const [typed, setTyped] = useState('')
  const remove = useAction(() => deleteAccount(uid), { success: 'Your account was deleted', refresh: [] })
  const { errors } = form.formState
  return (
    <>
      <PageHeader title="Account Settings" description={email} />
      <div className="max-w-xl space-y-4">
        <Card className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Theme</h2><p className="text-sm text-muted">Saved to your account.</p></div><ThemeToggle /></Card>
        <Card>
          <h2 className="mb-3 font-semibold">Change password</h2>
          <form noValidate className="space-y-4" onSubmit={form.handleSubmit((v) => password.mutate(v))}>
            <Field label="New password" error={errors.password?.message}><Input type="password" autoComplete="new-password" {...form.register('password')} /></Field>
            <Field label="Confirm new password" error={errors.confirm?.message}><Input type="password" autoComplete="new-password" {...form.register('confirm')} /></Field>
            <Button type="submit" loading={password.isPending}>Update password</Button>
          </form>
        </Card>
        <Card className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">Session</h2><Button variant="outline" onClick={() => signOut().catch((e) => toast.error(errorMessage(e)))}><LogOut />Log out</Button></Card>
        <Card className="border-error/40"><h2 className="font-semibold text-error">Delete account</h2><p className="mt-1 mb-3 text-sm text-muted">Permanently removes your profile, wardrobe, outfits, plans, history and images.</p><Button variant="danger" onClick={() => setDeleting(true)}><Trash2 />Delete my account</Button></Card>
      </div>
      <Modal open={deleting} onClose={() => { setDeleting(false); setTyped('') }} title="Delete your account?" description="This cannot be undone.">
        <div className="space-y-4">
          <Field label="Type DELETE to confirm"><Input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" /></Field>
          <Button variant="danger" className="w-full" disabled={typed !== 'DELETE'} loading={remove.isPending} onClick={() => remove.mutate(undefined)}>Delete account permanently</Button>
        </div>
      </Modal>
    </>
  )
}
