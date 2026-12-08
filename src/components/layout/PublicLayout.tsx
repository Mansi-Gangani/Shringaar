import { Suspense } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router'
import { Logo } from '@/components/common/Logo'
import { PageLoader } from '@/components/common/states'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/store/auth.store'

const LINKS = [['/explore', 'Explore'], ['/features', 'Features'], ['/how-it-works', 'How It Works'], ['/about', 'About'], ['/contact', 'Contact']]

export function PublicLayout() {
  const signedIn = useAuth((s) => !!s.session)
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-border bg-bg-2">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link to="/"><Logo className="h-12 sm:h-14" /></Link>
          <nav aria-label="Site" className="order-3 flex w-full flex-wrap gap-x-5 gap-y-1 text-sm md:order-none md:w-auto">
            {LINKS.map(([to, label]) => <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'font-semibold text-accent-text' : 'text-muted hover:text-fg')}>{label}</NavLink>)}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle className="hidden sm:inline-flex" />
            {signedIn ? <Button asChild size="sm"><Link to="/app">Open app</Link></Button> : (
              <>
                <Button asChild size="sm" variant="ghost"><Link to="/login">Log in</Link></Button>
                <Button asChild size="sm"><Link to="/register">Get Started</Link></Button>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1"><Suspense fallback={<div className="mx-auto max-w-6xl p-4"><PageLoader /></div>}><Outlet /></Suspense></main>
      <footer className="border-t border-border bg-bg-2">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-8 text-center text-sm">
          <Logo />
          <p className="text-muted">Your style, beautifully yours.</p>
          <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-5 gap-y-2">
            {[['/about', 'About'], ['/features', 'Features'], ['/contact', 'Contact'], ['/privacy', 'Privacy Policy'], ['/terms', 'Terms']].map(([to, label]) => <Link key={to} to={to} className="hover:text-accent-text">{label}</Link>)}
          </nav>
          <ThemeToggle className="sm:hidden" />
          <p className="text-xs text-muted">© {new Date().getFullYear()} SHRINGAAR. All rights reserved.</p>
        </div>
      </footer>
      <ScrollRestoration />
    </div>
  )
}
