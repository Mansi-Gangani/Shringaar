# SHRINGAAR

*Your style, beautifully yours.*

A responsive, gender-neutral digital wardrobe and outfit styling web app: catalogue clothing, build outfits on a mannequin or as a flat-lay, get rule-based suggestions, plan the week and track what you wear.

> **Status:** feature-complete and tested against a **local test server** (real SQL migrations and Row Level Security on local PostgreSQL, imitated Auth and Storage). It has **not yet been run against a Supabase Cloud project**. Follow [Supabase setup](#supabase-setup), then the [cloud checklist](#checks-to-run-on-your-supabase-project).

## Contents

- [Run locally](#run-locally)
- [Supabase setup](#supabase-setup)
- [Deployment](#deployment)
- [Testing](#testing)
- [Architecture](#architecture)
- [Database and security](#database-and-security)
- [Design system](#design-system)
- [How features behave](#how-features-behave)
- [Known limitations](#known-limitations)
- [Troubleshooting](#troubleshooting)

## Run locally

Requirements: Node.js 22.12 or newer, and npm.

```bash
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
npm run dev               # http://localhost:5173
```

Without credentials the public pages work, and sign-in and app pages show a "Setup required" notice.

## Supabase setup

### 1. Create a project

Sign up at <https://supabase.com/dashboard> and choose **New project**. Keep the database password somewhere safe. Dashboard labels below may change over time.

### 2. Add the URL and public key

In `.env`:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
VITE_CONTACT_EMAIL=            # optional, shown on the Contact page
```

- URL: **Project Settings → Data API**.
- Key: **Project Settings → API Keys**, the *publishable* key. The legacy `anon` key also works through `VITE_SUPABASE_ANON_KEY`.
- **Never** use a secret or `service_role` key. Everything starting with `VITE_` is visible in the browser, and the app refuses to start with a secret key.

Restart `npm run dev` after editing `.env`.

### 3. Apply the migrations

With the Supabase CLI:

```bash
npx supabase init                       # once; keeps the existing supabase/migrations
npx supabase login
npx supabase link --project-ref YOUR-PROJECT-REF
npx supabase db push
```

Or paste each file into the **SQL Editor** and run them **in this order**, once each:

1. `supabase/migrations/20261130000001_schema.sql`: tables, constraints, indexes
2. `supabase/migrations/20261130000002_functions.sql`: profile creation, wear counts, RPCs
3. `supabase/migrations/20261130000003_security.sql`: Row Level Security and grants
4. `supabase/migrations/20261130000004_storage.sql`: buckets and storage policies
5. `supabase/migrations/20261203000005_style_category.sql`: optional style category on profiles
6. `supabase/migrations/20261205000006_wardrobe_catalogue.sql`: expanded categories and sub-types (including Indian wear) and optional item details
7. `supabase/migrations/20261205000007_signup_style_category.sql`: carries the optional style category from the Create account form into the profile
8. `supabase/migrations/20261207000008_colour_names_and_analysis.sql`: exact colour shades (name and HEX) on wardrobe items, and skin depth and undertone on profiles

### 4. Storage buckets

Migration 4 creates them. Confirm under **Storage** that all four exist and are **private**:

| Bucket | Limit | Types |
|---|---|---|
| `wardrobe-images` | 5 MB | JPG, PNG, WEBP |
| `mannequin-assets` | 3 MB | PNG |
| `outfit-previews` | 3 MB | JPG, PNG, WEBP |
| `profile-avatars` | 2 MB | JPG, PNG, WEBP |

Files are stored under `<user id>/…` and shown through signed URLs that last one hour.

### 5. Authentication URLs

Under **Authentication → URL Configuration**:

- **Site URL:** `http://localhost:5173` while developing, your live URL after deploying.
- **Redirect URLs:** add `http://localhost:5173/**` and `https://YOUR-DOMAIN/**`.

Under **Authentication → Sign In / Providers → Email**, keep email confirmation on and set the minimum password length to 8.

### 6. Email delivery (important)

Supabase's built-in email service [only delivers to members of your Supabase organization](https://supabase.com/docs/guides/auth/auth-smtp) and is limited to a few messages per hour (2 when this was written). Sign-up with any other address fails with "Email address not authorized".

- To try the app, register with your own Supabase account email.
- Before real users join, configure **custom SMTP** in the Authentication settings.

Open verification and password-reset links **in the same browser** that requested them (the app uses the PKCE flow).

### 7. Google sign-in

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project and configure the OAuth consent screen.
2. Create an **OAuth client ID** of type *Web application*.
3. Authorised JavaScript origins: `http://localhost:5173` and your live URL.
4. Authorised redirect URI: `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`.
5. In Supabase, open **Authentication → Sign In / Providers → Google**, enable it and paste the client ID and secret. The secret stays in Supabase, never in `.env`.

Until this is done, "Continue with Google" will return an error.

### 8. Sample data (development only)

Register in the app, put your email into `supabase/seed.sql`, and run it in the SQL Editor. It adds six items named `[Sample] …`. They have no photos until you upload some. Never run it on production.

## Deployment

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the host's environment variables **before** building, because Vite embeds them at build time.

**Vercel:** push the folder to a Git repository, import it, keep the *Vite* preset (build `npm run build`, output `dist`) and deploy. `vercel.json` handles client-side routes.

**Netlify:** import the repository. `netlify.toml` sets the build and `public/_redirects` handles routes.

Select Node 22 on the host. After the first deploy, add the live URL to Supabase's Site URL and Redirect URLs and to the Google OAuth origins.

## Testing

| Command | What it checks | Needs |
|---|---|---|
| `npm run typecheck` | TypeScript | Node |
| `npm run lint` | ESLint | Node |
| `npm test` | 43 unit tests: colour rules and names, colour analysis, recommendations, composition geometry, statistics, validation | Node |
| `npm run test:db` | 59 checks of constraints, RLS, storage policies and RPCs | PostgreSQL 16, bash |
| `npm run test:e2e` | 30 browser workflows at several screen sizes | PostgreSQL 16, bash, Playwright Chromium |
| `npm run build` | Typecheck and production build | Node |

`test:db` and `test:e2e` are written for Linux (use WSL on Windows). They start a throwaway database on port 54329 and never touch your Supabase project. Before the first browser run: `npx playwright install chromium`. Set `PG_BIN` if PostgreSQL's binaries are not in the default location.

The test server in `tests/harness/` imitates only the Supabase calls this app makes. Passing tests show the app logic and SQL rules work; they do not prove behaviour on Supabase Cloud.

### Checks to run on your Supabase project

- [ ] Register, receive the email, verify, log in
- [ ] Refresh the page and stay signed in; log out
- [ ] Reset your password by email
- [ ] Sign in with Google
- [ ] Add an item with a photo, edit it, search for it, delete it
- [ ] Upload an avatar and a custom mannequin PNG
- [ ] Save a flat-lay, reopen it on a phone and compare the layout
- [ ] Plan an outfit, mark it worn, check Statistics
- [ ] With a second account, open the first account's item URL: it must say "Item not found"
- [ ] In **Advisors → Security**, review any warnings
- [ ] Delete a test account from Settings

## Architecture

React 19, Vite, TypeScript, Tailwind CSS 4, shadcn-style components on Radix UI, Lucide, TanStack Query, Zustand, React Hook Form with Zod, React Router, React Konva, Recharts and Supabase JS.

```text
src/
  components/   common, layout, ui, wardrobe, outfit-studio, planner
  pages/        public, auth, dashboard, wardrobe, studio, outfits,
                planner, recommendations, statistics, profile
  features/     authentication, outfit-studio (geometry and rendering)
  services/     supabase client, data access, recommendations, analytics
  store/        Zustand stores (UI state only)
  hooks/        TanStack Query hooks
  schemas/ types/ constants/ utils/
supabase/       migrations, seed.sql
public/         logo, mannequin artwork
scripts/        asset generation, logo preparation
tests/          unit, db, e2e, harness
```

Pages call hooks, hooks call services, and only services talk to Supabase. Server data lives in TanStack Query; Zustand holds interface state such as the theme and editor history.

## Database and security

Tables: `profiles`, `user_preferences`, `wardrobe_items`, `outfits`, `outfit_items`, `planner_entries`, `wear_logs`, `wear_log_items`.

- Row Level Security is enabled on every table and on stored files.
- Composite foreign keys on `(id, user_id)` make it impossible for an outfit, plan or wear log to reference another user's data.
- Column grants stop the browser from setting wear counts, ids or timestamps.
- Wear logs are created only by `mark_outfit_worn`. Saving or planning an outfit never counts as wearing it.
- `save_outfit` writes an outfit and its items in one transaction.
- One planned outfit per day. One wear record per outfit per day.
- Flat-lay positions are stored as fractions of the canvas, so layouts survive any screen size.

## Design system

All colours are tokens in `src/index.css`. The light theme is sampled from the logo: champagne `#F7E7CE`, hanger `#CF9853`, navy `#1F3A56`. These replace the brief's fallback accent because the logo is the primary reference; some text colours are darkened for contrast. Dark mode places the logo on its champagne backdrop so the black lettering stays readable. `scripts/prepare-logo.py` only removes the backdrop and trims margins; the original file is kept beside it. Typography is Inter.

## How features behave

**Mannequin.** An illustrated preview, not a fitting and not AI try-on. An item appears only if it has either a built-in template (tinted with its primary colour) or your own transparent 600 × 1200 PNG. Leggings and cardigans have no built-in template. Photos are never placed on the mannequin.

**Suggestions.** No AI service. A complete look needs footwear plus either a top and bottom or a one-piece. Items must carry the chosen occasion; items without season tags count as all-season. Colour rules use primary colours:

| Scheme | Rule |
|---|---|
| Neutral | Only black, white, grey, beige, cream, brown, navy or silver |
| Monochromatic | One colour, or all non-neutrals in one family |
| Warm / Cool | All non-neutrals share that temperature |
| Analogous | Different non-neutral hues within 90° |
| Complementary | Two hue groups 150–180° apart |

Combinations matching no rule are not suggested. Preferred colours and less-worn pieces rank higher.

**Look around (no login).** `/explore` is a public preview with made-up sample clothes: browse the wardrobe, view looks on the mannequin, try the real suggestion rules and see a sample week. Anything that would add or save data opens a "Log in to try this" window. The preview reads and writes no database data. Garments are drawn from the built-in mannequin artwork.

**Camera and background removal.** On Add Clothing, "Take photo" first shows an explanation, then the browser's own permission prompt, then a live preview; the photo is only kept after you press Save item. The camera needs https (or localhost). "Remove background automatically" is on by default and runs in the browser: it finds the backdrop colour from the photo's edges and removes the connected plain area, then crops to the clothing. It is not AI. It works best on a plain wall, sheet or floor, and keeps the original photo (with a message) when the backdrop is busy or the clothing matches it. Untick the box to use the original. Photos are never sent to another service.

**Plan my week.** On the Suggestions page, one button picks a complete outfit for each of the next 7 days. It cycles through your chosen occasions (or your favourites), prefers the combination that reuses the fewest pieces already used that week, and skips days that already have a plan. Nothing is saved until you press "Save outfits to my planner"; small wardrobes repeat pieces rather than fail.

**Wardrobe catalogue.** Seven categories (Tops, Bottoms, One-Piece and Sets, Outerwear, Footwear, Ethnic / Indian Wear, Accessories) with over 170 sub-types, from saree, lehenga and sherwani to juttis and maang tikka. Each item can also carry optional details: type or cut, fabric, weave or craft (for example Patan Patola, Bandhani), fit, pattern and up to 8 style tags. The detail fields suggest options but accept any text, and search covers them. The lists live in `src/constants/wardrobe.ts` and `src/constants/catalogue.ts`. After adding a sub-type, regenerate the database rule with `node --experimental-strip-types scripts/generate-catalogue-sql.mjs`, put it in a new migration, and the unit test fails if the two ever differ. Built-in mannequin drawings exist only for the original sub-types; everything else shows in the wardrobe and flat-lay, and on the mannequin with your own transparent PNG.

**Style category.** An optional question (on the Create account form; otherwise on the Dashboard, then Profile) with Womenswear, Menswear or No preference. Womenswear hides clothing types sold as menswear (for example sherwani, ties, tuxedos) and Menswear hides womenswear types (for example sarees, dresses, skirts, heels) from the item form, the wardrobe filters and suggestions. Shared types such as jeans or sneakers always show. Items you already added stay in your wardrobe and can still be edited, but suggestions leave them out. No preference, or no answer, shows everything. The type lists are `LEANS` in `src/constants/wardrobe.ts`.

**Colour names and picker.** Every item stores its exact shade (name and HEX, for example "Burgundy" `#800020`). The 519 names come from the supplied colour guide (`src/constants/colorNames.ts`). On Add Clothing the colours found in the photo are listed with their names, and "Pick a spot on the photo" lets you tap any point to use that exact colour. The name is the closest shade in the guide. You can also choose from the full list. Behind the scenes each shade is also matched to one of the 20 base colours, which drive outfit matching, filters and statistics, so "Burgundy" counts as maroon. Colour reading happens in the browser and is not AI: it works best on a photo with the background removed, and it cannot read a photo the browser blocks from drawing.

**Colour analysis.** `/app/colours` asks for a skin depth (8 swatches) and an undertone (warm, cool, neutral or olive, with a three-question helper), and can save both to the profile. From a fixed table it lists best clothing colours, neutrals, colours to use sparingly, and accessories (metals, stones, bag and shoe colours, frames). It rates the Pantone Colour of the Year 2027 (Aqua Splash) and the Spring/Summer 2027 trend colours against your palette and checks which of your tops, one-pieces, layers and accessories already suit you. The trend list is a fixed snapshot ("as of December 2026", `TRENDS` in `src/features/colour-analysis/analysis.ts`) and needs updating by hand; swatches use the closest shade in the colour guide, not official Pantone values. No photo of your face is used. This is a styling guideline, not a science.

**Deleting.** Settings, or the Delete account card on Profile, removes your account after you type DELETE: files first, then every row through the `delete_own_account` function. Deleting a clothing item removes it from outfits and wear records; an existing outfit preview image keeps showing it until the outfit is saved again. Deleting an outfit removes its plans but keeps wear history.

## Known limitations

- Not yet verified on Supabase Cloud, Google OAuth, real email delivery, Vercel or Netlify.
- Browser tests run in Chromium only (with a fake camera); touch gestures and the real camera have not been tested on a physical phone.
- Background removal is colour-based, not AI: busy backgrounds, shadows, or clothing the same colour as the backdrop are kept unchanged or may leave rough edges.
- No formal accessibility audit or screen-reader test.
- Statistics, suggestions and the outfit list load all of a user's rows; very large collections would benefit from server-side aggregation.
- The Contact page shows an email address only; there is no contact form.
- Privacy Policy and Terms are plain starting text and need review before public launch.

## Troubleshooting

| Problem | Fix |
|---|---|
| "Setup required" | Fill in `.env` and restart the dev server |
| "Email address not authorized" | See [Email delivery](#6-email-delivery-important) |
| Email link says invalid or expired | Request a new one and open it in the same browser |
| `relation … does not exist` | Apply all eight migrations in order |
| Images fail to upload | Check the four buckets and migration 4 |
| Google sign-in error | Recheck the redirect URI and enable the provider |
| 404 on refresh after deploying | Make sure `vercel.json` or `_redirects` was deployed |
