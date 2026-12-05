# Development checklist

Legend: [x] implemented and verified locally · [ ] still needs verification

"Verified locally" means unit, database or browser tests against the local test server, not Supabase Cloud.

## Phase 1: Foundation
- [x] Project setup, design tokens, light and dark themes, logo
- [x] Routing, protected routes, responsive layout
- [x] Public "Take a look around" preview with sample data; features ask for login
- [x] Migrations, Row Level Security
- [x] Register, verify, log in, log out, session restore, password reset (imitated auth and email)
- [ ] Same flows on Supabase Cloud
- [ ] Google OAuth

## Phase 2: Wardrobe
- [x] Add, view, edit, delete, image upload and validation
- [x] Search, filters, sorting, grid and list views
- [x] Camera capture with explanation and permission handling; automatic plain-background removal with undo
- [ ] Real camera and background removal on a physical phone

## Phase 3: Outfit Studio
- [x] Mannequin slots, compatibility notice, save and reopen
- [x] Flat-lay drag, resize, rotate, layers, replace, undo and redo
- [x] Normalised positions preserved on a phone-sized screen
- [ ] Touch gestures on a physical device

## Phase 4: Outfit management
- [x] Saved outfits, details, editing, deletion, favourites, filters, previews

## Phase 5: Smart features
- [x] Recommendations and colour rules
- [x] Weekly and monthly planner, wear tracking
- [x] Statistics from database records
- [x] Dashboard, profile, avatar, preferences, account deletion
- [x] Plan my week: automatic non-repeating outfits for 7 days, saved to the planner on request
- [x] Expanded catalogue with Indian wear, weaves and crafts, and optional item details
- [ ] Catalogue stored in the database so styles can be added without a deployment
- [x] Optional style category: ordering and ranking only, nothing hidden
- [ ] Style category on Supabase Cloud (run migrations 5 and 7 first): choose it on Create account, then confirm the Profile shows it

## Phase 6: Finalisation
- [x] Typecheck, lint, production build
- [x] Unit, database and browser tests
- [x] No horizontal overflow at 320, 390, 768, 1024 and 1440 px
- [x] README with setup, deployment and testing guides
- [ ] Supabase Cloud checks (see README)
- [ ] Deploy to Vercel or Netlify
- [ ] Accessibility audit; Firefox and Safari
