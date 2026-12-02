import { LogOut, Menu } from 'lucide-react'
import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { toast } from 'sonner'
import { Logo } from '@/components/common/Logo'
import { PageLoader } from '@/components/common/states'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/dialog'
import { usePreferences } from '@/hooks/queries'
import { signOut } from '@/services/auth.service'
import { useTheme } from '@/store/theme.store'
import { cn } from '@/utils/cn'
import { errorMessage } from '@/utils/errors'
import { NAV, PRIMARY } from './nav'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn('flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium', isActive ? 'bg-accent-soft font-semibold' : 'text-muted hover:bg-input hover:text-fg')

function SideMenu({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <>
      <nav aria-label="Main" className="space-y-1">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/app'} className={linkClass} onClick={onNavigate}><Icon className="size-5" aria-hidden />{label}</NavLink>
        ))}
      </nav>
      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        <ThemeToggle />
        <Button variant="ghost" size="icon" aria-label="Log out" title="Log out" onClick={() => signOut().catch((e) => toast.error(errorMessage(e)))}><LogOut /></Button>
      </div>
    </>
  )
}

export function AppLayout() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const { data: prefs } = usePreferences()
  // The account's saved theme follows the user across devices.
  useEffect(() => { if (prefs) useTheme.getState().setTheme(prefs.theme) }, [prefs])

  return (
    <div className="min-h-dvh lg:pl-64">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-card focus:p-3">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col overflow-y-auto border-r border-border bg-bg-2 p-4 lg:flex">
        <Link to="/app" className="mb-5 self-center"><Logo className="h-24" /></Link>
        <SideMenu />
      </aside>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-bg-2 px-4 lg:hidden">
        <Link to="/app"><Logo className="h-11" /></Link>
        <Button variant="ghost" size="icon" aria-label="Open menu" onClick={() => setOpen(true)}><Menu /></Button>
      </header>
      <Modal open={open} onClose={() => setOpen(false)} title="Menu"><div className="flex flex-col"><SideMenu onNavigate={() => setOpen(false)} /></div></Modal>
      <main id="main" className="mx-auto w-full max-w-6xl px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:pb-10">
        <Suspense key={pathname} fallback={<PageLoader />}><Outlet /></Suspense>
      </main>
      <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-bg-2 pb-[env(safe-area-inset-bottom)] lg:hidden">
        {PRIMARY.map(({ to, label, short, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/app'} className={({ isActive }) => cn('flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium', isActive ? 'text-accent-text' : 'text-muted')}>
            <Icon className="size-5" aria-hidden />{short ?? label}
          </NavLink>
        ))}
      </nav>
      <ScrollRestoration />
    </div>
  )
}
