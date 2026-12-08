import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router'
import { Camera, Shirt } from 'lucide-react'
import { EmptyState, PageHeader, QueryView } from '@/components/common/states'
import { StorageImage } from '@/components/common/StorageImage'
import { Button } from '@/components/ui/button'
import { ChipGroup } from '@/components/ui/chips'
import { Field, Input, Select, Textarea } from '@/components/ui/field'
import { CameraCapture } from '@/components/wardrobe/CameraCapture'
import { ImageDropzone } from '@/components/wardrobe/ImageDropzone'
import { MannequinAssetField, type AssetChoice } from '@/components/wardrobe/MannequinAssetField'
import type { ColorKey } from '@/constants/colors'
import { PhotoColors, ShadeSelect, ShadeSummary, type ColorTarget } from '@/components/wardrobe/ColorPicker'
import { shadeFromHex, shadeOfItem, type ShadeValue } from '@/utils/shade'
import { BUILTIN_TEMPLATES } from '@/constants/mannequin'
import { CRAFTS, FABRICS, FITS, MAX_STYLE_TAGS, PATTERNS, STYLE_TAGS, VARIANTS } from '@/constants/catalogue'
import { CATEGORIES, CATEGORY_KEYS, OCCASIONS, SEASONS, subcategoriesFor, subcategoriesOf } from '@/constants/wardrobe'
import { useAction, useItem, useProfile } from '@/hooks/queries'
import { wardrobeItemSchema, type WardrobeItemValues } from '@/schemas'
import { removeFiles, uploadImage } from '@/services/storage.service'
import { createItem, updateItem } from '@/services/wardrobe.service'
import { useUserId } from '@/store/auth.store'
import type { WardrobeItem } from '@/types'
import { cutOutBackground } from '@/utils/background'
import { optimizeImage } from '@/utils/image'

function ItemForm({ item }: { item?: WardrobeItem }) {
  const uid = useUserId()
  const navigate = useNavigate()
  const [file, setFile] = useState<File | null>(null)
  const [original, setOriginal] = useState<File | null>(null)
  const [autoCut, setAutoCut] = useState(true)
  const [cut, setCut] = useState<{ working: boolean; message: string }>({ working: false, message: '' })
  const [cameraOpen, setCameraOpen] = useState(false)
  /** Applies (or skips) automatic background removal; the original is always kept so it can be restored. */
  const prepare = async (source: File, remove: boolean) => {
    if (!remove) { setFile(source); setCut({ working: false, message: '' }); return }
    setCut({ working: true, message: 'Removing the background…' })
    try {
      const r = await cutOutBackground(source)
      setFile(r.file); setCut({ working: false, message: r.message })
    } catch {
      setFile(source); setCut({ working: false, message: 'The background could not be removed, so the original photo is kept.' })
    }
  }
  const choose = (f: File) => { setOriginal(f); void prepare(f, autoCut) }
  const [imageError, setImageError] = useState<string | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const profile = useProfile()
  const saved = item?.mannequin_asset_url
  const [asset, setAsset] = useState<AssetChoice>(!saved ? { kind: 'none' } : saved.startsWith('builtin:') ? { kind: 'builtin' } : { kind: 'custom', file: null })
  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl) }, [previewUrl])

  const form = useForm<WardrobeItemValues>({
    resolver: zodResolver(wardrobeItemSchema),
    defaultValues: {
      name: item?.name ?? '', category: item?.category, subcategory: item?.subcategory ?? '',
      primary_color: item?.primary_color ?? '', primary_color_name: shadeOfItem(item?.primary_color ?? null, item?.primary_color_name ?? null, item?.primary_color_hex ?? null).name, primary_color_hex: shadeOfItem(item?.primary_color ?? null, item?.primary_color_name ?? null, item?.primary_color_hex ?? null).hex,
      secondary_color: item?.secondary_color ?? '', secondary_color_name: shadeOfItem(item?.secondary_color ?? null, item?.secondary_color_name ?? null, item?.secondary_color_hex ?? null).name, secondary_color_hex: shadeOfItem(item?.secondary_color ?? null, item?.secondary_color_name ?? null, item?.secondary_color_hex ?? null).hex,
      occasions: item?.occasions ?? [], seasons: item?.seasons ?? [], description: item?.description ?? '',
      variant: item?.variant ?? '', fabric: item?.fabric ?? '', craft: item?.craft ?? '', fit: item?.fit ?? '', pattern: item?.pattern ?? '', style_tags: item?.style_tags ?? [],
    },
  })
  const { errors } = form.formState
  const [category, subcategory, occasions, seasons, styleTags] = useWatch({ control: form.control, name: ['category', 'subcategory', 'occasions', 'seasons', 'style_tags'] })
  const [pKey, pName, pHex, sKey, sName, sHex] = useWatch({ control: form.control, name: ['primary_color', 'primary_color_name', 'primary_color_hex', 'secondary_color', 'secondary_color_name', 'secondary_color_hex'] })
  const primary: ShadeValue = { key: pKey as ColorKey | '', name: pName, hex: pHex }, secondary: ShadeValue = { key: sKey as ColorKey | '', name: sName, hex: sHex }
  const [target, setTarget] = useState<ColorTarget>('primary')
  const setShade = (which: ColorTarget, s: ShadeValue) => {
    const opts = { shouldDirty: true, shouldValidate: which === 'primary' && form.formState.isSubmitted }
    form.setValue(`${which}_color`, s.key, opts); form.setValue(`${which}_color_name`, s.name, opts); form.setValue(`${which}_color_hex`, s.hex, opts)
  }

  const save = useAction(async (v: WardrobeItemValues) => {
    const uploaded: { image?: string; asset?: string } = {}
    try {
      if (file) {
        setProgress(0)
        uploaded.image = await uploadImage('wardrobe-images', uid, await optimizeImage(file), setProgress)
      }
      let mannequin: string | null = null
      if (asset.kind === 'builtin' && BUILTIN_TEMPLATES[v.subcategory]) mannequin = `builtin:${BUILTIN_TEMPLATES[v.subcategory]}`
      if (asset.kind === 'custom') {
        if (asset.file) mannequin = uploaded.asset = await uploadImage('mannequin-assets', uid, asset.file)
        else mannequin = saved && !saved.startsWith('builtin:') ? saved : null
      }
      const input = {
        ...v, name: v.name.trim(), primary_color: v.primary_color as ColorKey,
        secondary_color: (v.secondary_color || null) as ColorKey | null,
        secondary_color_name: v.secondary_color ? v.secondary_color_name || null : null, secondary_color_hex: v.secondary_color ? v.secondary_color_hex || null : null,
        description: v.description.trim() || null, variant: v.variant.trim() || null, fabric: v.fabric.trim() || null, craft: v.craft.trim() || null,
        fit: v.fit.trim() || null, pattern: v.pattern.trim() || null, style_tags: v.style_tags, image_url: uploaded.image ?? item!.image_url, mannequin_asset_url: mannequin,
      }
      const result = item ? await updateItem(item.id, input) : await createItem(uid, input)
      if (item && uploaded.image) await removeFiles('wardrobe-images', [item.image_url])
      if (saved && saved !== mannequin) await removeFiles('mannequin-assets', [saved])
      return result
    } catch (e) {
      // Do not leave orphaned files behind when the database write fails.
      await removeFiles('wardrobe-images', [uploaded.image])
      await removeFiles('mannequin-assets', [uploaded.asset])
      throw e
    } finally {
      setProgress(null)
    }
  }, { success: item ? 'Item updated' : 'Item added to your wardrobe', refresh: ['items'], onDone: (r) => navigate(`/app/wardrobe/${r.id}`) })

  const submit = form.handleSubmit((v) => {
    if (!file && !item) { setImageError('Add a photo of this item.'); return }
    if (asset.kind === 'custom' && !asset.file && !(saved && !saved.startsWith('builtin:'))) { setImageError('Choose your custom mannequin PNG, or change the mannequin option.'); return }
    setImageError(null)
    save.mutate(v)
  }, () => { if (!file && !item) setImageError('Add a photo of this item.') })

  return (
    <form noValidate onSubmit={submit} className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="space-y-4">
        <ImageDropzone onFile={choose} error={imageError} onError={setImageError}
          preview={previewUrl ? <img src={previewUrl} alt="Selected clothing preview" className="size-full object-contain" />
            : item ? <StorageImage bucket="wardrobe-images" path={item.image_url} alt={item.name} className="size-full" /> : null} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button variant="outline" size="sm" onClick={() => setCameraOpen(true)}><Camera />Take photo</Button>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-(--accent)" checked={autoCut} disabled={cut.working}
              onChange={(e) => { setAutoCut(e.target.checked); if (original) void prepare(original, e.target.checked) }} />
            Remove background automatically
          </label>
        </div>
        {cut.message && <p role="status" className="text-xs text-muted">{cut.message}</p>}
        {cameraOpen && <CameraCapture onClose={() => setCameraOpen(false)} onPhoto={(f) => { setImageError(null); choose(f) }} />}
        {progress !== null && (
          <div>
            <progress max={100} value={progress} className="h-2 w-full accent-(--accent)" aria-label="Upload progress" />
            <p role="status" className="text-xs text-muted">{progress < 100 ? `Uploading… ${progress}%` : 'Saving…'}</p>
          </div>
        )}
        <PhotoColors file={file} storedPath={item?.image_url} target={target} onTarget={setTarget} onPick={(t, hex) => { setShade(t, shadeFromHex(hex)); setTarget(t) }} />
        <MannequinAssetField subcategory={subcategory} value={asset} onChange={setAsset} hasSavedCustom={!!saved && !saved.startsWith('builtin:')} />
      </div>
      <div className="space-y-4">
        <Field label="Name" error={errors.name?.message}><Input maxLength={80} placeholder="e.g. Indigo linen shirt" {...form.register('name')} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category" error={errors.category?.message}>
            <Select {...form.register('category', { onChange: () => { form.setValue('subcategory', ''); if (asset.kind === 'builtin') setAsset({ kind: 'none' }) } })}>
              <option value="">Choose…</option>{CATEGORY_KEYS.map((c) => <option key={c} value={c}>{CATEGORIES[c].label}</option>)}
            </Select>
          </Field>
          <Field label="Subcategory" error={errors.subcategory?.message}>
            {/* Re-mounts when options change so the saved value is selected. */}
            <Select key={category ?? 'none'} disabled={!category} {...form.register('subcategory')}>
              <option value="">Choose…</option>
              {category && subcategoriesFor(subcategoriesOf(category), profile.data?.style_category, item?.subcategory).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </Field>
          <Field label="Primary colour" error={errors.primary_color?.message ?? errors.primary_color_hex?.message}>
            <ShadeSelect value={primary} onChange={(s) => setShade('primary', s)} />
          </Field>
          <Field label="Secondary colour (optional)">
            <ShadeSelect optional value={secondary} onChange={(s) => setShade('secondary', s)} />
          </Field>
        </div>
        <ShadeSummary primary={primary} secondary={secondary} />
        <ChipGroup legend="Occasions" options={OCCASIONS} value={occasions} onChange={(v) => form.setValue('occasions', v)} />
        <ChipGroup legend="Seasons (leave empty for all-season)" options={SEASONS} value={seasons} onChange={(v) => form.setValue('seasons', v)} />
        <fieldset className="space-y-3 rounded-xl border border-border p-3">
          <legend className="px-1 text-sm font-semibold">More details (optional)</legend>
          <p className="text-xs text-muted">Pick a suggestion or type your own. Nothing here is required.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Type or cut" error={errors.variant?.message}><Input list="dl-variant" maxLength={60} placeholder={subcategory ? 'e.g. choose a suggestion' : 'Choose a subcategory first'} {...form.register('variant')} /></Field>
            <Field label="Fabric" error={errors.fabric?.message}><Input list="dl-fabric" maxLength={60} {...form.register('fabric')} /></Field>
            <Field label="Weave or craft" error={errors.craft?.message}><Input list="dl-craft" maxLength={60} placeholder="e.g. Patan Patola, Bandhani" {...form.register('craft')} /></Field>
            <Field label="Fit" error={errors.fit?.message}><Input list="dl-fit" maxLength={60} {...form.register('fit')} /></Field>
            <Field label="Pattern" error={errors.pattern?.message}><Input list="dl-pattern" maxLength={60} {...form.register('pattern')} /></Field>
          </div>
          <datalist id="dl-variant">{(VARIANTS[subcategory] ?? []).map((o) => <option key={o} value={o} />)}</datalist>
          <datalist id="dl-fabric">{FABRICS.map((o) => <option key={o} value={o} />)}</datalist>
          <datalist id="dl-craft">{CRAFTS.map((o) => <option key={o} value={o} />)}</datalist>
          <datalist id="dl-fit">{FITS.map((o) => <option key={o} value={o} />)}</datalist>
          <datalist id="dl-pattern">{PATTERNS.map((o) => <option key={o} value={o} />)}</datalist>
          <ChipGroup legend={`Style (up to ${MAX_STYLE_TAGS})`} options={STYLE_TAGS} value={styleTags}
            onChange={(v) => form.setValue('style_tags', v.slice(0, MAX_STYLE_TAGS))} />
        </fieldset>
        <Field label="Description (optional)" error={errors.description?.message}><Textarea maxLength={500} {...form.register('description')} /></Field>
        <div className="flex gap-2">
          <Button type="submit" loading={save.isPending} disabled={cut.working}>{item ? 'Save changes' : 'Save item'}</Button>
          <Button asChild variant="outline"><Link to={item ? `/app/wardrobe/${item.id}` : '/app/wardrobe'}>Cancel</Link></Button>
        </div>
      </div>
    </form>
  )
}

export const AddItem = () => (<><PageHeader title="Add Clothing" description="Upload a photo and describe the piece." /><ItemForm /></>)
export function EditItem() {
  const query = useItem(useParams().id!)
  return (
    <>
      <PageHeader title="Edit Clothing" />
      <QueryView query={query}>{(item) => (item ? <ItemForm key={item.id} item={item} /> : <EmptyState icon={Shirt} title="Item not found" message="It may have been deleted." />)}</QueryView>
    </>
  )
}
