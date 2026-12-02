import { Suspense } from 'react'
import { Link, Outlet } from 'react-router'
import { Logo } from '@/components/common/Logo'
import { PageLoader } from '@/components/common/states'
import { Card } from '@/components/ui/card'
import { configProblem } from '@/services/supabase/config'
import { SetupNotice } from './SetupNotice'

export function AuthLayout() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-5 px-4 py-8">
      <Link to="/"><Logo className="h-28" /></Link>
      {configProblem && <SetupNotice />}
      <Card className="w-full sm:p-7"><Suspense fallback={<PageLoader />}><Outlet /></Suspense></Card>
    </main>
  )
}
