# Abodee — notes for Claude sessions

Boarding house listing and management system for Mati City, Davao Oriental (academic final project).
Live site: https://abodee-ashy.vercel.app · Development branch: `claude/sharp-pasteur-yipoaw` · Production: `main` (Vercel, functions in `hnd1`, Supabase in `ap-northeast-1`).

Read first: `docs/project-plan.md` (requirements, architecture, design decisions), `docs/database/` (schema, RLS), `docs/testing.md`, `docs/deployment.md`. Skills in `.claude/skills/` (design-taste-frontend, frontend-design, ui-ux-pro-max) guide all design work.

## Working rules (from the project owner)

- **One step at a time.** For each step: explain simply → change → `npm run check` + `npm run build` → commit and push to the development branch → report how to check it on the live site after merging → **stop and wait for "continue"**.
- **Strict scope.** Do NOT change the database schema, migrations, RLS policies, auth, permissions, routes, form validation, environment variables or deployment config. Exceptions: a Storage policy fix in Step 1 and the sample-data cleanup in Step 9 — show the exact SQL first and wait; the owner runs SQL manually in the Supabase SQL Editor.
- Stack is fixed: Next.js, Tailwind, shadcn/ui, Phosphor Icons, Motion. No other UI/animation libraries (no GSAP).
- Never delete existing data except in Step 9 (after approval). Never expose the service-role key.
- The owner is a beginner: explain in simple words.

## Current task checklist (design and fixes pass)

- [x] **Step 1** — Fix photo upload. Root cause: phone photos (3–10 MB, HEIC) were refused by the 5 MB client check before uploading; fix: in-browser resize to 1600px + WebP/JPEG under ~1 MB (`src/lib/prepare-image.ts`), persistent per-file progress and errors, reorder (`movePhotoAction`, existing `sort_order` column). No policy/SQL change needed.
- [x] **Step 2** — Landlord dashboard functional layout: overview = account summary row + one card per property (total / vacant "X of Y" / occupied / new inquiries, unavailable noted); occupants grouped property → room, current only (past kept in DB); payments grouped property → room with property filter; "Property N: name" cards with Edit + Manage rooms; Recent activity removed. Read-only query changes only (`src/server/queries/landlord.ts`).
- [x] **Step 3** — Admin dashboard: Recent activity section removed (and the three queries that only fed it, in `getAdminOverview`); the six summary cards and all other admin pages unchanged.
- [x] **Step 4** — Design direction APPROVED: `docs/design/step4-proposal.md` + `docs/design/step4-style-tile.png`. **Font option A (Inter only)**; palette approved (ink `#1D1B19`, stone `#5A544D`, cream `#F7F2EA`, brown `#5E3E2E`, olive `#6D6A46`, clay `#936538`, espresso `#2A211C` sidebar/footer).
- [x] **Step 5** — Design system: Inter only (`src/app/layout.tsx`), approved tokens + type scale (body 17px, `text-sm` 15px, `text-xs` 13px minimum) in `src/app/globals.css`, espresso sidebar/footer, 44px buttons with press feedback, status badges, olive empty states, larger dialogs, `MotionProvider` (reduce-motion aware) and `Reveal`/`staggerDelay` (safe scroll fade-in, for Steps 6–8). axe: 0 violations on 18 pages; no text under 13px.
- [x] **Step 6** — Landing page: photo hero (`public/images/hero-boarding-house.jpg`, owner's photo) with glass header (`over-photo:` variant in globals.css + `HeaderScrollState`), glass search, glass spotlight card; featured / recently added from DB with empty state; Why Abodee with marked photo placeholders (set `photo` in `reasons` in `src/app/(public)/page.tsx` when photos arrive); FAQ accordion (`#faq`); "How it works" and illustrations removed (sample SVG paths now show the neutral placeholder); share image rebuilt from the photo (`opengraph-image.jpg`). Read-only `getListingStats` added.
- [x] **Step 7** — Dashboards visual restyle (solid, no glass): espresso sidebar w-72 with 24px icons, tan active pill, user avatar card, area pill; phone menu as scrollable pill row; `StatCard` with coloured icon tiles (`tone`, amber "attention" when action is needed) and hover lift; property cards with occupancy bar and tinted metric tiles; segmented pill tabs; tables with tinted uppercase header and roomier cells; status badges with a dot; cards `rounded-2xl` + `shadow-card` token. Homepage search button changed to olive. Visual only — no queries, routes or logic changed. axe 0 on 16 dashboard/admin pages.
- [x] **Design refresh (owner asked: "not AI slop", use the skills)** — palette replaced by **"Limewash and pine"** (from the hero photo): limewash `#F3F4F0`, ink `#18201B`, slate `#535B55`, pine `#2E5B44` (primary), leaf `#3F6B53`, mango `#B7791F` (featured star only), bay blue `#2F5D73` (info), deep pine `#16211B` (sidebar/footer). Token names unchanged (`olive*`, `brand*` now hold pine/mango). One system: radius 0.5rem (8px controls, `rounded-xl` cards), every field/button 44px with the same outline/hover/focus, flat bordered cards (shadow only on a hovered link card), badges `rounded-md` with a dot, Phosphor regular icons (fill = active), logo = pine square. Removed AI tells (frontend-design list): ALL-CAPS labels, "·" meta strings, "→" on links, spaced em dashes in copy, identical icon-tile stat cards (now one `StatGroup` panel), per-card scroll fade-ins. Motion: hero photo settle, sliding sidebar highlight (`layoutId`), occupancy bar fill, homepage `WordHighlight` statement (the one scroll moment), card lift + photo zoom on hover. Homepage: featured + recent merged into one "Places to stay" section.
- [x] **Step 8** — Property cards (Design refresh) and detail page, visual only: photo-first gallery (1 large + up to 4, "All N photos" glass label over the photo, viewer with arrow keys, thumbnails, 0.2s crossfade, focus returns), one sticky card for price + inquiry form (`#inquiry`), phone `MobileInquiryBar` that hides while the form is on screen, rooms with dot badges and ink prices, plain pine amenity icons, house rules as a checked two-column list, Google Maps as an outline button, contact rows as 44px links. Illustrations never shown (gallery filters them). axe 0 on detail (desktop/phone), admin review and the viewer.
- [x] **Step 9** — Sample/test data removed by the owner: `supabase/maintenance/step9-preview.sql` (read-only) then `step9-delete.sql` (one transaction with safety checks) removed the demo landlord + 3 sample listings, jade@gmail.com, and all abodee.test.* accounts with their data; owner emptied Storage → property-photos by hand (all folders belonged to test accounts). Verified: no public listings, test admin login fails. Migration 7 still holds the sample-listing seed (runs only on a fresh database).
- [x] **Step 10** — Final review: `docs/final-review.md` (files and scope, colour/contrast table, checks, live-site test checklist, owner to-dos). Last fixes: footer links 44px, sort box flexible at 320px, hero barangay value left-aligned, unused `Reveal` removed. Final: check + build + 46/46 db tests pass; axe 0 and no sideways scroll on 30 public page×width runs (320–1440).

## Follow-up: app-style redesign (owner's reference images)

- [x] **Step 11, part 1** — shared look + dashboards: pill buttons/fields/selects, `surface` utility (white, `rounded-3xl`, soft shadow) for every card, radius 0.75rem, chip tabs (dark active chip), coloured `StatusSelect` chip dropdown (inquiry status), `InitialsAvatar`, `DashboardGreeting` ("Hi, name"), `QuickActions` tiles, `StatCard` fact tiles with icon circles, photo-led `PropertySummaryCard` and property/approval cards, `InquiryCard` message cards, floating sidebar on desktop and floating `MobileTabBar` on phones (`short` labels in nav items). Read-only: overview query adds cover photo + barangay.
- [ ] **Step 11, part 2** — public pages (homepage, listing cards, listing page) in the same app style.

## Useful commands

```bash
npm run check     # lint + typecheck
npm run build     # production build (needs .env.local)
npm run test:db   # database tests in in-memory PostgreSQL
```
