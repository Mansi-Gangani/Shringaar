import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { FEATURES, STEPS } from './content'

const frame = (path: string) => <img key={path} src={`/mannequin/${path}.png`} alt="" className="absolute inset-0 size-full object-contain" />

/** Illustration built from the app's own artwork; labelled so it is not mistaken for user data. */
function Preview() {
  return (
    <figure className="mx-auto w-full max-w-md">
      <div className="grid grid-cols-5 gap-3 rounded-3xl border border-border bg-accent-soft p-4 shadow-lg">
        <div className="col-span-3 rounded-2xl bg-white p-2">
          <div className="relative aspect-[1/2]">{['base/mannequin', 'footwear/boots', 'bottoms/trousers', 'tops/tee', 'outerwear/blazer', 'accessories/bag'].map(frame)}</div>
        </div>
        <div className="col-span-2 grid content-between gap-3">
          {[['tops/shirt', '71 175 458 458'], ['bottoms/skirt', '84 462 431 431'], ['footwear/sneakers', '182 1006 236 236']].map(([p, view]) => (
            <svg key={p} viewBox={view} aria-hidden className="aspect-square w-full rounded-2xl bg-white">
              <image href={`/mannequin/${p}.png`} width={600} height={1200} />
            </svg>
          ))}
        </div>
      </div>
      <figcaption className="mt-2 text-center text-xs text-muted">Illustrative preview of the wardrobe and Outfit Studio</figcaption>
    </figure>
  )
}

export function Landing() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-20">
        <div>
          <p className="text-sm font-semibold tracking-[0.3em] text-accent-text">SHRINGAAR</p>
          <h1 className="mt-3 text-4xl font-bold text-balance sm:text-5xl">Your Wardrobe. Your Creativity. Your Style.</h1>
          <p className="mt-4 max-w-lg text-lg text-muted">Organize your closet, create effortless outfits, and discover new ways to express your personal style — all in one place.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild><Link to="/register">Get Started <ArrowRight /></Link></Button>
            <Button asChild variant="outline"><Link to="/explore">Take a look around</Link></Button>
            <Button asChild variant="ghost"><a href="#features">Explore Features</a></Button>
          </div>
        </div>
        <Preview />
      </section>
      <section id="features" aria-labelledby="features-h" className="border-y border-border bg-bg-2 py-14">
        <div className="mx-auto max-w-6xl px-4">
          <h2 id="features-h" className="text-2xl font-bold sm:text-3xl">Feature highlights</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <Card key={title}><Icon className="size-6 text-accent-text" aria-hidden /><h3 className="mt-3 font-semibold">{title}</h3><p className="mt-1 text-sm text-muted">{text}</p></Card>
            ))}
          </div>
        </div>
      </section>
      <section aria-labelledby="how-h" className="mx-auto max-w-6xl px-4 py-14">
        <h2 id="how-h" className="text-2xl font-bold sm:text-3xl">How it works</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([title, text], i) => (
            <li key={title}><Card className="h-full"><span className="grid size-9 place-items-center rounded-full bg-accent font-bold text-accent-fg">{i + 1}</span><h3 className="mt-3 font-semibold">{title}</h3><p className="mt-1 text-sm text-muted">{text}</p></Card></li>
          ))}
        </ol>
      </section>
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="rounded-3xl bg-[#1f3a56] px-6 py-14 text-center text-[#f7e7ce]">
          <h2 className="text-3xl font-bold">Make Every Outfit Count.</h2>
          <Button asChild className="mt-6"><Link to="/register">Start Your Style Journey</Link></Button>
        </div>
      </section>
    </>
  )
}
