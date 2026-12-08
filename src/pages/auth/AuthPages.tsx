import { zodResolver } from '@hookform/resolvers/zod'
import { MailCheck } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import type { z } from 'zod'
import { PageLoader } from '@/components/common/states'
import { Button } from '@/components/ui/button'
import { Field, Input, PasswordInput, Select } from '@/components/ui/field'
import { STYLE_CATEGORIES } from '@/constants/wardrobe'
import { emailSchema, loginSchema, newPasswordSchema, registerSchema } from '@/schemas'
import * as authService from '@/services/auth.service'
import { configProblem } from '@/services/supabase/config'
import { useAuth } from '@/store/auth.store'
import { errorMessage } from '@/utils/errors'

const blocked = !!configProblem
const Title = ({ title, sub }: { title: string; sub?: string }) => (
  <div className="mb-5 text-center"><h1 className="text-2xl font-bold">{title}</h1>{sub && <p className="mt-1 text-sm text-muted">{sub}</p>}</div>
)
const FormError = ({ children }: { children?: ReactNode }) => (children ? <p role="alert" className="rounded-xl bg-error/10 p-3 text-sm text-error">{children}</p> : null)
const TextLink = ({ to, children }: { to: string; children: ReactNode }) => <Link to={to} className="font-semibold text-accent-text underline">{children}</Link>

/** Errors Supabase appends to redirect links (expired or reused email links). */
function urlError(): string | null {
  const params = new URLSearchParams(window.location.search + '&' + window.location.hash.slice(1))
  return params.get('error_description')
}
function useSubmit() {
  const [error, setError] = useState<string | null>(null)
  const run = async (fn: () => Promise<void>) => {
    setError(null)
    try { await fn() } catch (e) { setError(errorMessage(e)) }
  }
  return { error, run }
}
function GoogleButton() {
  const [busy, setBusy] = useState(false)
  return (
    <>
      <div className="my-4 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
      <Button variant="outline" className="w-full" disabled={blocked} loading={busy}
        onClick={() => { setBusy(true); authService.signInWithGoogle().catch((e) => { toast.error(errorMessage(e)); setBusy(false) }) }}>
        Continue with Google
      </Button>
    </>
  )
}

export function Login() {
  const form = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } })
  const { error, run } = useSubmit()
  const { errors, isSubmitting } = form.formState
  return (
    <>
      <Title title="Welcome back" sub="Sign in to your wardrobe" />
      <form noValidate className="space-y-4" onSubmit={form.handleSubmit((v) => run(() => authService.signIn(v.email, v.password)))}>
        <FormError>{error ?? urlError()}</FormError>
        <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" {...form.register('email')} /></Field>
        <Field label="Password" error={errors.password?.message}><PasswordInput autoComplete="current-password" {...form.register('password')} /></Field>
        <div className="text-right text-sm"><TextLink to="/forgot-password">Forgot password?</TextLink></div>
        <Button type="submit" className="w-full" loading={isSubmitting} disabled={blocked}>Log in</Button>
      </form>
      <GoogleButton />
      <p className="mt-5 text-center text-sm">New here? <TextLink to="/register">Create an account</TextLink></p>
      {error?.startsWith('Verify') && <p className="mt-2 text-center text-sm"><TextLink to="/verify-email">Resend verification email</TextLink></p>}
    </>
  )
}

export function Register() {
  const form = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema), defaultValues: { fullName: '', email: '', password: '', confirm: '', styleCategory: '' } })
  const { error, run } = useSubmit()
  const navigate = useNavigate()
  const { errors, isSubmitting } = form.formState
  return (
    <>
      <Title title="Create your account" sub="Your style, beautifully yours." />
      <form noValidate className="space-y-4" onSubmit={form.handleSubmit((v) => run(async () => {
        const { needsVerification } = await authService.signUp(v.email, v.password, v.fullName, v.styleCategory)
        if (needsVerification) navigate('/verify-email', { state: { email: v.email } })
      }))}>
        <FormError>{error}</FormError>
        <Field label="Full name" error={errors.fullName?.message}><Input autoComplete="name" {...form.register('fullName')} /></Field>
        <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" {...form.register('email')} /></Field>
        <Field label="Password" error={errors.password?.message} hint="At least 8 characters with a letter and a number"><PasswordInput autoComplete="new-password" {...form.register('password')} /></Field>
        <Field label="Confirm password" error={errors.confirm?.message}><PasswordInput autoComplete="new-password" {...form.register('confirm')} /></Field>
        <Field label="Style category (optional)" hint="Womenswear hides menswear clothing types, and the other way round. Choose No preference to see everything. You can change it later.">
          <Select {...form.register('styleCategory')}>
            <option value="">Choose later</option>
            {STYLE_CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Field>
        <Button type="submit" className="w-full" loading={isSubmitting} disabled={blocked}>Create account</Button>
      </form>
      <GoogleButton />
      <p className="mt-5 text-center text-sm">Already registered? <TextLink to="/login">Log in</TextLink></p>
      <p className="mt-2 text-center text-xs text-muted">By continuing you accept the <TextLink to="/terms">Terms</TextLink> and <TextLink to="/privacy">Privacy Policy</TextLink>.</p>
    </>
  )
}

function EmailForm({ label, defaultEmail = '', onSend }: { label: string; defaultEmail?: string; onSend: (email: string) => Promise<void> }) {
  const form = useForm<z.infer<typeof emailSchema>>({ resolver: zodResolver(emailSchema), defaultValues: { email: defaultEmail } })
  const { error, run } = useSubmit()
  return (
    <form noValidate className="space-y-4" onSubmit={form.handleSubmit((v) => run(() => onSend(v.email)))}>
      <FormError>{error}</FormError>
      <Field label="Email" error={form.formState.errors.email?.message}><Input type="email" autoComplete="email" {...form.register('email')} /></Field>
      <Button type="submit" className="w-full" loading={form.formState.isSubmitting} disabled={blocked}>{label}</Button>
    </form>
  )
}

export function ForgotPassword() {
  const [sent, setSent] = useState(false)
  return (
    <>
      <Title title="Forgot password" sub="We will email you a reset link." />
      {sent ? <p role="status" className="text-center text-sm">If an account exists for that address, a reset link is on its way. Open it in this same browser.</p>
        : <EmailForm label="Send reset link" onSend={async (e) => { await authService.requestPasswordReset(e); setSent(true) }} />}
      <p className="mt-5 text-center text-sm"><TextLink to="/login">Back to log in</TextLink></p>
    </>
  )
}

export function ResetPassword() {
  const { session, ready } = useAuth()
  const navigate = useNavigate()
  const form = useForm<z.infer<typeof newPasswordSchema>>({ resolver: zodResolver(newPasswordSchema), defaultValues: { password: '', confirm: '' } })
  const { error, run } = useSubmit()
  const { errors, isSubmitting } = form.formState
  if (!ready) return <PageLoader />
  if (!session) {
    return (
      <>
        <Title title="Reset link not valid" sub={urlError() ?? 'The link has expired, was already used, or was opened in a different browser.'} />
        <p className="text-center text-sm"><TextLink to="/forgot-password">Request a new link</TextLink></p>
      </>
    )
  }
  return (
    <>
      <Title title="Set a new password" sub={session.user.email} />
      <form noValidate className="space-y-4" onSubmit={form.handleSubmit((v) => run(async () => {
        await authService.updatePassword(v.password)
        useAuth.getState().set({ recovery: false })
        toast.success('Password updated')
        navigate('/app', { replace: true })
      }))}>
        <FormError>{error}</FormError>
        <Field label="New password" error={errors.password?.message}><PasswordInput autoComplete="new-password" {...form.register('password')} /></Field>
        <Field label="Confirm new password" error={errors.confirm?.message}><PasswordInput autoComplete="new-password" {...form.register('confirm')} /></Field>
        <Button type="submit" className="w-full" loading={isSubmitting}>Update password</Button>
      </form>
    </>
  )
}

export function VerifyEmail() {
  const { session, ready } = useAuth()
  const email = (useLocation().state as { email?: string } | null)?.email
  if (!ready) return <PageLoader />
  if (session?.user.email_confirmed_at) {
    return (
      <div className="text-center">
        <MailCheck className="mx-auto mb-3 size-9 text-success" aria-hidden />
        <Title title="Email verified" sub="Your account is ready." />
        <Button asChild><Link to="/app">Open SHRINGAAR</Link></Button>
      </div>
    )
  }
  return (
    <>
      <Title title="Verify your email" sub={email ? `We sent a verification link to ${email}.` : 'Enter your email to receive a new verification link.'} />
      <FormError>{urlError()}</FormError>
      <EmailForm label="Resend verification email" defaultEmail={email} onSend={async (e) => { await authService.resendVerification(e); toast.success('Verification email sent') }} />
      <p className="mt-5 text-center text-sm">Already verified? <TextLink to="/login">Log in</TextLink></p>
    </>
  )
}
