import type { ReactNode } from 'react'
import { Card } from '@/components/ui/card'
import { FEATURES, STEPS } from './content'

const Page = ({ title, children }: { title: string; children: ReactNode }) => (
  <article className="mx-auto max-w-3xl space-y-4 px-4 py-12 leading-relaxed [&_h2]:pt-4 [&_h2]:text-xl [&_h2]:font-semibold"><h1 className="text-3xl font-bold">{title}</h1>{children}</article>
)
export const About = () => (
  <Page title="About SHRINGAAR">
    <p><strong>Shringaar</strong> (श्रृंगार) is an Indian word for adornment: the care and joy of styling yourself. SHRINGAAR brings that idea to your everyday wardrobe.</p>
    <p>It helps you see everything you own, combine it in new ways and plan what to wear. Categories and suggestions are open to everyone, with no gender-based restrictions.</p>
    <p className="text-muted">Your style, beautifully yours.</p>
  </Page>
)
export const Features = () => (
  <Page title="Features">
    <div className="grid gap-4 sm:grid-cols-2">{FEATURES.map(({ icon: Icon, title, text }) => <Card key={title}><Icon className="size-6 text-accent-text" aria-hidden /><h2 className="!pt-2 !text-base">{title}</h2><p className="text-sm text-muted">{text}</p></Card>)}</div>
  </Page>
)
export const HowItWorks = () => (
  <Page title="How It Works">
    <ol className="space-y-3">{STEPS.map(([t, d], i) => <li key={t}><Card><h2 className="!pt-0">{i + 1}. {t}</h2><p className="mt-1 text-muted">{d}</p></Card></li>)}</ol>
  </Page>
)
export function Contact() {
  const email = import.meta.env.VITE_CONTACT_EMAIL
  return (
    <Page title="Contact">
      <p>Questions, feedback or a data request? Write to us.</p>
      {email ? <p><a className="font-semibold text-accent-text underline" href={`mailto:${email}`}>{email}</a></p>
        : <p className="text-muted">A contact address has not been published for this installation yet.</p>}
    </Page>
  )
}
export const Privacy = () => (
  <Page title="Privacy Policy">
    <h2>What is stored</h2>
    <p>Your email address and sign-in details; your name, avatar and style preferences, including an optional style category (womenswear, menswear or no preference) that only changes the order of lists and suggestions; the clothing photos and details you add; and your outfits, plans and wear history.</p>
    <h2>Where it is stored</h2>
    <p>Data is held in a Supabase project (database, authentication and file storage) run by the operator of this installation. If you sign in with Google, Google shares your basic profile and email address.</p>
    <h2>Who can see it</h2>
    <p>Database and storage access rules limit your records and images to your own account. Images are private and shown through temporary links; anyone you give such a link to can open it until it expires. The operator of the installation has administrative access to the underlying service.</p>
    <h2>Camera and photos</h2>
    <p>If you choose Take photo, your browser asks for camera permission. The camera is used only while the camera window is open, nothing is recorded, and only the photo you keep is saved after you press Save item. Automatic background removal runs inside your browser; your photo is not sent to any other service.</p>
    <h2>Browser storage</h2>
    <p>Your sign-in session and theme choice are kept in your browser. No advertising or analytics trackers are included.</p>
    <h2>Deleting your data</h2>
    <p>You can delete items and outfits at any time, or delete your whole account from Settings, which removes your records and uploaded images.</p>
  </Page>
)
export const Terms = () => (
  <Page title="Terms and Conditions">
    <h2>Using the service</h2><p>Keep your sign-in details secure and use SHRINGAAR lawfully.</p>
    <h2>Your content</h2><p>You keep ownership of what you upload. Only upload images you have the right to use. They are processed solely to provide the app to you.</p>
    <h2>Suggestions and previews</h2><p>Outfit suggestions follow simple colour, occasion and season rules. Mannequin previews are illustrations and do not show how a garment will fit.</p>
    <h2>Availability</h2><p>The service is provided as is, without guarantees of uninterrupted availability. Keep your own copies of important photos.</p>
    <h2>Changes and closure</h2><p>These terms may be updated. You can stop using the service and delete your account at any time.</p>
  </Page>
)
