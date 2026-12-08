import { zodResolver } from '@hookform/resolvers/zod'
import { Camera } from 'lucide-react'
import { Link } from 'react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import type { z } from 'zod'
import { ErrorState, PageHeader, PageLoader } from '@/components/common/states'
import { StorageImage } from '@/components/common/StorageImage'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ChipGroup, ColorMultiPicker } from '@/components/ui/chips'
import { Field, Input, Select, Textarea } from '@/components/ui/field'
import { OCCASIONS, STYLE_CATEGORIES } from '@/constants/wardrobe'
import { useAction, usePreferences, useProfile } from '@/hooks/queries'
import { profileSchema, validateImageFile } from '@/schemas'
import { changeAvatar, updatePreferences, updateProfile } from '@/services/profile.service'
import { useAuth } from '@/store/auth.store'
import type { Profile, UserPreferences } from '@/types'
import { optimizeImage } from '@/utils/image'

function Forms({ profile, prefs }: { profile: Profile; prefs: UserPreferences }) {
  const email = useAuth((s) => s.session?.user.email)
  const form = useForm<z.infer<typeof profileSchema>>({ resolver: zodResolver(profileSchema), defaultValues: { full_name: profile.full_name, preferred_style: profile.preferred_style ?? '', style_category: profile.style_category ?? '' } })
  const [colors, setColors] = useState(prefs.preferred_colors)
  const [occasions, setOccasions] = useState(prefs.preferred_occasions)
  const saveProfile = useAction((v: z.infer<typeof profileSchema>) => updateProfile(profile.id, { full_name: v.full_name.trim(), preferred_style: v.preferred_style.trim() || null, style_category: v.style_category || null }), { success: 'Profile saved', refresh: ['profile'] })
  const avatar = useAction(async (file: File) => changeAvatar(profile.id, await optimizeImage(file, 512), profile.avatar_url), { success: 'Avatar updated', refresh: ['profile'] })
  const savePrefs = useAction(() => updatePreferences(profile.id, { preferred_colors: colors, preferred_occasions: occasions }), { success: 'Preferences saved', refresh: ['preferences'] })
  const { errors } = form.formState
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-4">
        <h2 className="font-semibold">Your details</h2>
        <div className="flex items-center gap-4">
          {profile.avatar_url ? <StorageImage bucket="profile-avatars" path={profile.avatar_url} alt="Your avatar" className="size-20 rounded-full !object-cover" />
            : <span aria-hidden className="grid size-20 place-items-center rounded-full bg-accent text-3xl font-bold text-accent-fg">{(profile.full_name || 'S').charAt(0).toUpperCase()}</span>}
          <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold focus-within:outline-2 focus-within:outline-ring hover:bg-input">
            <Camera className="size-4" aria-hidden />{avatar.isPending ? 'Uploading…' : 'Change avatar'}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={avatar.isPending} onChange={(e) => {
              const file = e.target.files?.[0]; e.target.value = ''
              if (!file) return
              const problem = validateImageFile(file)
              if (problem) toast.error(problem); else avatar.mutate(file)
            }} />
          </label>
        </div>
        <p className="text-sm text-muted">{email}</p>
        <form noValidate className="space-y-4" onSubmit={form.handleSubmit((v) => saveProfile.mutate(v))}>
          <Field label="Full name" error={errors.full_name?.message}><Input autoComplete="name" {...form.register('full_name')} /></Field>
          <Field label="Your style, in your words" error={errors.preferred_style?.message}><Textarea maxLength={300} placeholder="e.g. Relaxed silhouettes, earthy tones" {...form.register('preferred_style')} /></Field>
          <Field label="Style category (optional)" error={errors.style_category?.message}>
            <Select {...form.register('style_category')}>
              <option value="">Not chosen yet</option>
              {STYLE_CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </Field>
          <p className="-mt-2 text-xs text-muted">Clothing types sold for the other section are hidden from lists and suggestions. Items you already added stay in your wardrobe. Choose No preference to see everything.</p>
          <Button type="submit" loading={saveProfile.isPending}>Save profile</Button>
        </form>
      </Card>
      <Card className="space-y-5">
        <h2 className="font-semibold">Styling preferences</h2>
        <ColorMultiPicker legend="Preferred colours" value={colors} onChange={setColors} />
        <ChipGroup legend="Preferred occasions" options={OCCASIONS} value={occasions} onChange={setOccasions} />
        <p className="text-xs text-muted">Suggestions favour your preferred colours.</p>
        <Button loading={savePrefs.isPending} onClick={() => savePrefs.mutate(undefined)}>Save preferences</Button>
      </Card>
      <Card className="space-y-2">
        <h2 className="font-semibold">Colour analysis</h2>
        <p className="text-sm text-muted">{profile.skin_tone && profile.undertone ? 'Your colour profile is saved.' : 'Find the colours and accessories that suit your complexion.'}</p>
        <Button asChild variant="outline"><Link to="/app/colours">Open Colour Analysis</Link></Button>
      </Card>
      <Card className="space-y-2 border-error/40">
        <h2 className="font-semibold text-error">Delete account</h2>
        <p className="text-sm text-muted">Permanently removes your profile, wardrobe, outfits, plans, history and images.</p>
        <Button asChild variant="outline"><Link to="/app/settings">Go to delete account</Link></Button>
      </Card>
    </div>
  )
}
export function ProfilePage() {
  const profile = useProfile(), prefs = usePreferences()
  const error = profile.error ?? prefs.error
  return (
    <>
      <PageHeader title="Profile" />
      {profile.data && prefs.data ? <Forms profile={profile.data} prefs={prefs.data} />
        : error ? <ErrorState error={error} onRetry={() => { void profile.refetch(); void prefs.refetch() }} /> : <PageLoader />}
    </>
  )
}
