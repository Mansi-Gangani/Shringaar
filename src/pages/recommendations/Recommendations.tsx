import { Dices, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { EmptyState, PageHeader, QueryView } from '@/components/common/states'
import { SuggestionCard } from '@/components/common/SuggestionCard'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, Select } from '@/components/ui/field'
import { OCCASIONS, SEASONS, titleCase, type Occasion, type Season } from '@/constants/wardrobe'
import { useAllItems, usePreferences, useProfile } from '@/hooks/queries'
import { WeekPlanner } from './WeekPlanner'
import { recommend, SCHEMES, type RecommendationResult, type Scheme } from '@/services/recommendation.service'

export function Recommendations() {
  const items = useAllItems()
  const prefs = usePreferences(), profile = useProfile()
  const [occasion, setOccasion] = useState<Occasion | ''>('')
  const [season, setSeason] = useState<Season | ''>('')
  const [scheme, setScheme] = useState<Scheme | ''>('')
  const [result, setResult] = useState<(RecommendationResult & { occasion: Occasion | ''; run: number }) | null>(null)
  const favourites = prefs.data?.preferred_occasions ?? []

  return (
    <>
      <PageHeader title="Smart Suggestions" description="Rule-based combinations from clothes you own. No AI involved." />
      <QueryView query={items}>{(wardrobe) => wardrobe.length === 0
        ? <EmptyState icon={Sparkles} title="Nothing to combine yet" message="Add a few pieces and suggestions will appear here." action={<Button asChild><Link to="/app/wardrobe/new">Add Clothing</Link></Button>} />
        : (
          <>
            <WeekPlanner wardrobe={wardrobe} favourites={favourites} preferredColors={prefs.data?.preferred_colors} styleCategory={profile.data?.style_category} />
            <Card className="mb-5">
              <form className="grid gap-3 sm:grid-cols-4" onSubmit={(e) => {
                e.preventDefault()
                setResult({ ...recommend(wardrobe, { occasion, season, scheme, preferredColors: prefs.data?.preferred_colors, styleCategory: profile.data?.style_category }), occasion, run: (result?.run ?? 0) + 1 })
              }}>
                <Field label="Occasion"><Select value={occasion} onChange={(e) => setOccasion(e.target.value as Occasion | '')}><option value="">Any occasion</option>{OCCASIONS.map((o) => <option key={o} value={o}>{titleCase(o)}{favourites.includes(o) ? ' ★' : ''}</option>)}</Select></Field>
                <Field label="Season"><Select value={season} onChange={(e) => setSeason(e.target.value as Season | '')}><option value="">Any season</option>{SEASONS.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}</Select></Field>
                <Field label="Colour matching"><Select value={scheme} onChange={(e) => setScheme(e.target.value as Scheme | '')}><option value="">Any compatible</option>{SCHEMES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}</Select></Field>
                <Button type="submit" className="self-end"><Dices />{result ? 'Shuffle' : 'Generate outfits'}</Button>
              </form>
            </Card>
            <div aria-live="polite">
              {!result ? <p className="text-center text-sm text-muted">Choose your options, then generate.</p>
                : result.reason ? <EmptyState icon={Sparkles} title="No complete outfit found" message={result.reason} />
                : <div className="grid gap-4 md:grid-cols-2">{result.suggestions.map((s) => <SuggestionCard key={`${result.run}-${s.key}`} suggestion={s} occasion={result.occasion} />)}</div>}
            </div>
          </>
        )}</QueryView>
    </>
  )
}
