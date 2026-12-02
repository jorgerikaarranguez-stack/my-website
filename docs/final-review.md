# Abodee: final review of the design and fixes pass (Steps 1–10)

Live site: https://abodee-ashy.vercel.app · Branch: `claude/sharp-pasteur-yipoaw`

## 1. What was done

| Step | Result |
|---|---|
| 1. Photo upload | Phone photos (3–10 MB, HEIC) were refused before uploading. They are now resized in the browser to 1600 px and under ~1 MB, with progress that stays on screen, clear errors, and reordering. No database or policy change. |
| 2. Landlord dashboard | One card per property (rooms, vacant "X of Y", occupied, new inquiries); occupants and payments grouped by property and room; payments filter by property. |
| 3. Admin dashboard | "Recent activity" removed; the six summary numbers kept. |
| 4–5. Design system | Inter only; one set of colours, sizes and components (see section 3). |
| 6. Homepage | Owner's photo as the cover, glass header and search over it, real listings only, FAQ, no drawings. |
| 7. Dashboards | Same look as the public site, solid (no glass). |
| Design refresh | "Limewash and pine" palette taken from the cover photo; one style for every button, field, card and badge; AI-template habits removed; purposeful motion. |
| 8. Listing page | Photos first, photo viewer, one price-and-inquiry card, price bar on phones. |
| 9. Data cleanup | Sample listings, demo landlord, test accounts and the "jade" account removed by the owner with a checked, single-transaction script; photo folders emptied. |
| 10. Final review | This document; last fixes (footer link size, sort box on small phones, unused code removed). |

## 2. Scope kept

Not changed at any point: database schema and migrations, RLS policies, auth, permissions, routes, form validation rules, environment variables, deployment config (`vercel.json`, `next.config.ts`). Stack unchanged: Next.js, Tailwind, shadcn/ui, Phosphor Icons, Motion (one shadcn component added: Accordion). The only data change was Step 9, run by the owner.

## 3. Design rules now in place

- **Font:** Inter only. Body 17 px, tables and forms 15 px, smallest text 13 px.
- **Colours** (all text pairs pass WCAG AA):

  | Name | Hex | Use | Contrast |
  |---|---|---|---|
  | Limewash | `#F3F4F0` | page background | — |
  | Ink | `#18201B` | text | 15.1 : 1 on limewash |
  | Slate | `#535B55` | secondary text | 6.3 : 1 on limewash, 7.0 : 1 on white |
  | Pine | `#2E5B44` | buttons, links, focus | 7.8 : 1 with white text |
  | Leaf | `#3F6B53` | bars | 6.1 : 1 with white |
  | Mango | `#B7791F` | featured star only | decorative |
  | Bay blue | `#2F5D73` | info notes | 6.0 : 1 on its tint |
  | Deep pine | `#16211B` | sidebar, footer, login panel | 14.5 : 1 with its text |
  | Status pairs | success, warning, danger, info | badges | 5.2–6.0 : 1 |

- **Components:** every button and field is 44 px tall with the same 8 px corners, outline, hover and focus ring; cards are white with a thin border (a shadow only when a clickable card is hovered); status badges have a coloured dot; icons are Phosphor outline (filled = the page you are on).
- **Glass** only on top of photos (homepage header, search frame, featured card, "All photos" label), with a solid fallback.
- **Motion** (0.2–1.4 s, transform and opacity only, all off under "reduce motion"): cover photo settles, sliding sidebar highlight, occupancy bars fill, one scroll-lit sentence on the homepage, card lift and photo zoom on hover, photo viewer crossfade.

## 4. Checks run (final)

| Check | Result |
|---|---|
| `npm run check` (lint + types) | pass |
| `npm run build` | pass |
| `npm run test:db` (database rules) | 46 / 46 pass |
| axe accessibility (WCAG 2.2 AA), public pages at 320, 390, 768, 1024, 1440 px | 0 problems on all 30 page × width runs |
| axe, 16 dashboard and admin pages + listing page + photo viewer | 0 problems (checked in Steps 7–8 and the design refresh) |
| Sideways scrolling | none at any width (fixed: sort box at 320 px) |
| Smallest text | 13 px |
| Tap targets | buttons and fields 44 px; footer links raised to 44 px |
| Keyboard | first Tab reaches "Skip to main content", focus ring visible, photo viewer works with ← → Esc and returns focus |
| Reduced motion | nothing stays faded or hidden |

**Not re-checked after Step 9:** the dashboards at every width, because the test accounts used to log in were deleted. They passed before the cleanup; the checklist below covers them with your own accounts.

## 5. Test checklist for the live site (after merging)

Public, no login:
- [ ] Homepage: cover photo fills the top, header is frosted and turns solid when you scroll.
- [ ] Search "Dahican" or pick a barangay, press Search → listings page with the filter applied.
- [ ] Menu → FAQ jumps to the questions; each question opens and closes.
- [ ] With no listings: "No listings yet" with a "List your property" button.
- [ ] On a phone: ☰ menu opens; no sideways scrolling anywhere.

Landlord (your new account):
- [ ] Register, then add a property with rooms.
- [ ] Photos tab: upload photos straight from your phone (several at once); each shows progress then "Added".
- [ ] Reorder photos with the arrows and choose a cover.
- [ ] Submit for review.
- [ ] Overview shows one card per property with an occupancy bar; the sidebar highlight slides between pages.
- [ ] Add an occupant to a room, then record a payment; both appear grouped under the property and room.

Admin:
- [ ] Listing approvals: approve your property.
- [ ] Homepage and Browse listings now show it, with your cover photo.
- [ ] Listing page: big photo, "All N photos" opens the viewer (← → Esc), price and inquiry card on the right.
- [ ] On a phone: the price bar at the bottom jumps to the form and hides while the form is on screen.
- [ ] Send yourself an inquiry (no login, private window) → it appears under Inquiries in the landlord dashboard.
- [ ] Edit the listing description → it goes back to "Pending review" and is hidden until approved again.

## 6. Still to do (owner)

- **Photos for "Why Abodee":** three landscape photos, at least 1600 × 1200 px, daylight, ordinary and welcoming: a simple bedspace or shared room; a landlord at the gate or common area (with permission); a street in Mati City. Until then the section shows marked placeholders.
- **Supabase → Authentication → URL Configuration:** set Site URL to `https://abodee-ashy.vercel.app` and add it to Redirect URLs (from Phase 8), so email links open the live site.
- Merge `claude/sharp-pasteur-yipoaw` into `main` to publish Steps 1–10.
- Migration 7 still contains the sample-listing seed; it only runs on a brand-new database.
