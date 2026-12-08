import { CalendarPlus, Plus, Shirt, Sparkles, SquarePen } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { OutfitCard } from '@/components/common/OutfitCard'
import { ErrorState, PageLoader } from '@/components/common/states'
import { StorageImage } from '@/components/common/StorageImage'
import { SuggestionCard } from '@/components/common/SuggestionCard'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ItemCard } from '@/components/wardrobe/ItemCard'
import { STYLE_CATEGORIES, titleCase } from '@/constants/wardrobe'
import { useAction, useAllItems, useOutfits, usePlanner, usePreferences, useProfile } from '@/hooks/queries'
import { updateProfile } from '@/services/profile.service'
import { recommend } from '@/services/recommendation.service'
import { addDays, formatDate, todayISO, weekDays } from '@/utils/date'

const Section = ({ title, to, link, children }: { title: string; to: string; link: string; children: ReactNode }) => (
  <section className="mt-8"><div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">{title}</h2><Link to={to} className="text-sm font-semibold text-accent-text">{link}</Link></div>{children}</section>
)
const Nothing = ({ children }: { children: ReactNode }) => <p className="rounded-2xl border border-dashed border-border p-5 text-sm text-muted">{children}</p>
const DISMISS_KEY = 'shringaar-style-prompt-dismissed'
const dismissed = () => { try { return sessionStorage.getItem(DISMISS_KEY) === '1' } catch { return false } }
/** One-time optional question; "No preference" counts as an answer so it is not asked again. */
function StylePrompt({ userId }: { userId: string }) {
  const [hidden, setHidden] = useState(dismissed)
  const save = useAction((v: 'male' | 'female' | 'any') => updateProfile(userId, { style_category: v }), { success: 'Saved. You can change this on your profile.', refresh: ['profile'] })
  if (hidden) return null
  return (
    <Card className="mt-4" role="region" aria-label="Style category question">
      <h2 className="font-semibold">Which section should we show first?</h2>
      <p className="mt-1 text-sm text-muted">Optional. Womenswear hides menswear clothing types, and Menswear hides womenswear ones, in lists and suggestions. Choose No preference to see everything. You can change it on your profile.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {STYLE_CATEGORIES.map(([v, l]) => <Button key={v} variant="outline" disabled={save.isPending} onClick={() => save.mutate(v)}>{l}</Button>)}
        <Button variant="ghost" onClick={() => { try { sessionStorage.setItem(DISMISS_KEY, '1') } catch { /* private mode */ } setHidden(true) }}>Not now</Button>
      </div>
    </Card>
  )
}
/** Stable pseudo-random sequence so today's suggestion does not change on every render. */
function seeded(text: string) {
  let h = [...text].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
  return () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296 }
}

export function Dashboard() {
  const today = todayISO()
  const week = weekDays(today)
  const profile = useProfile(), prefs = usePreferences(), items = useAllItems(), outfits = useOutfits()
  const plans = usePlanner(week[0], addDays(today, 14))
  // Deterministic for the day, so it stays stable between renders.
  const suggestion = items.data ? recommend(items.data, { occasion: '', season: '', scheme: '', preferredColors: prefs.data?.preferred_colors, styleCategory: profile.data?.style_category, count: 1, random: seeded(today) }) : null
  const error = profile.error ?? items.error ?? outfits.error ?? plans.error
  if (!profile.data || !items.data || !outfits.data || !plans.data) {
    return error ? <ErrorState error={error} onRetry={() => { void profile.refetch(); void items.refetch(); void outfits.refetch(); void plans.refetch() }} /> : <PageLoader />
  }
  const favorites = outfits.data.filter((o) => o.is_favorite)
  const upcoming = plans.data.filter((p) => p.planned_date >= today).slice(0, 4)
  const outfit = (id: string) => outfits.data.find((o) => o.id === id)
  const first = profile.data.full_name.split(' ')[0]
  const stats: [string, number, string][] = [['Wardrobe items', items.data.length, '/app/wardrobe'], ['Saved outfits', outfits.data.length, '/app/outfits'], ['Favourite outfits', favorites.length, '/app/outfits?favorites=1']]
  const actions = [['/app/wardrobe/new', 'Add Clothing', Plus], ['/app/studio', 'Create Outfit', SquarePen], ['/app/wardrobe', 'Open Wardrobe', Shirt], ['/app/planner', 'Plan an Outfit', CalendarPlus], ['/app/recommendations', 'Explore Suggestions', Sparkles]] as const

  return (
    <>
      <Card className="flex flex-wrap items-center gap-4 bg-accent-soft">
        {profile.data.avatar_url ? <StorageImage bucket="profile-avatars" path={profile.data.avatar_url} alt="Your avatar" className="size-16 rounded-full !object-cover" />
          : <span aria-hidden className="grid size-16 place-items-center rounded-full bg-accent text-2xl font-bold text-accent-fg">{(first || 'S').charAt(0).toUpperCase()}</span>}
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold break-words sm:text-3xl">Welcome{first ? `, ${first}` : ''}</h1>
          <p className="text-sm text-muted">{profile.data.preferred_style || (prefs.data?.preferred_occasions.length ? `Styling for ${prefs.data.preferred_occasions.map(titleCase).join(', ')}` : 'Your style, beautifully yours.')}</p>
        </div>
        <Button asChild variant="outline" size="sm"><Link to="/app/profile">View profile</Link></Button>
      </Card>
      {profile.data.style_category === null && <StylePrompt userId={profile.data.id} />}
      <div className="mt-4 grid grid-cols-3 gap-3">{stats.map(([label, value, to]) => <Link key={label} to={to}><Card className="h-full hover:border-accent"><p className="text-3xl font-bold" data-stat={label}>{value}</p><p className="text-xs text-muted sm:text-sm">{label}</p></Card></Link>)}</div>
      <nav aria-label="Quick actions" className="mt-4 flex flex-wrap gap-2">{actions.map(([to, label, Icon], i) => <Button key={to} asChild variant={i ? 'outline' : 'primary'}><Link to={to}><Icon />{label}</Link></Button>)}</nav>

      <Section title="This week" to="/app/planner" link="Open planner">
        <ol className="grid grid-cols-7 gap-1 sm:gap-2">{week.map((d) => {
          const o = outfit(plans.data.find((p) => p.planned_date === d)?.outfit_id ?? '')
          return (
            <li key={d} className={`min-w-0 rounded-xl border bg-card p-1 text-center sm:p-2 ${d === today ? 'border-accent ring-1 ring-accent' : 'border-border'}`}>
              <p className="text-[11px] font-semibold sm:text-xs">{formatDate(d, { weekday: 'short' })}</p>
              {o ? <Link to={`/app/outfits/${o.id}`} aria-label={`${formatDate(d)}: ${o.title}`}><StorageImage bucket="outfit-previews" path={o.preview_image_url} alt="" className="mt-1 aspect-[4/5] w-full rounded-lg" /></Link>
                : <p className="mt-1 grid aspect-[4/5] place-items-center rounded-lg bg-input text-xs text-muted">—<span className="sr-only">Nothing planned</span></p>}
            </li>
          )
        })}</ol>
      </Section>
      <Section title="Upcoming planned outfits" to="/app/planner" link="Plan more">
        {upcoming.length === 0 ? <Nothing>Nothing planned for the next two weeks.</Nothing> : (
          <ul className="grid gap-2 sm:grid-cols-2">{upcoming.map((p) => <li key={p.id}><Link to={`/app/outfits/${p.outfit_id}`} className="flex justify-between gap-3 rounded-xl border border-border bg-card p-3 text-sm hover:border-accent"><span className="truncate font-medium">{outfit(p.outfit_id)?.title}</span><span className="shrink-0 text-muted">{p.planned_date === today ? 'Today' : formatDate(p.planned_date, { weekday: 'short', day: 'numeric', month: 'short' })}</span></Link></li>)}</ul>
        )}
      </Section>
      <Section title="Suggestion for you" to="/app/recommendations" link="More suggestions">
        {suggestion?.suggestions[0] ? <div className="max-w-xl"><SuggestionCard key={suggestion.suggestions[0].key} suggestion={suggestion.suggestions[0]} occasion="" /></div> : <Nothing>{suggestion?.reason}</Nothing>}
      </Section>
      <Section title="Recently added clothing" to="/app/wardrobe" link="View wardrobe">
        {items.data.length === 0 ? <Nothing>No clothing yet.</Nothing> : <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{items.data.slice(0, 4).map((i) => <ItemCard key={i.id} item={i} />)}</div>}
      </Section>
      <Section title="Recently created outfits" to="/app/outfits" link="View all">
        {outfits.data.length === 0 ? <Nothing>No outfits yet.</Nothing> : <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{outfits.data.slice(0, 4).map((o) => <OutfitCard key={o.id} outfit={o} />)}</div>}
      </Section>
      {favorites.length > 0 && <Section title="Favourites" to="/app/outfits?favorites=1" link="All favourites"><div className="grid grid-cols-2 gap-4 md:grid-cols-4">{favorites.slice(0, 4).map((o) => <OutfitCard key={o.id} outfit={o} />)}</div></Section>}
    </>
  )
}
