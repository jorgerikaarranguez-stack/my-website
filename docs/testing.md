# Testing Report

> Phase 7 · 2026-12-02 · All tests run against a production build (`next build && next start`) and the live Supabase project, except the database suite, which runs in-memory.
> Test data used fictional accounts (`abodee.test.*@example.com`) and records labelled "ZZ" or "Sample", cleaned up or archived afterwards.

## Summary

| Area | Method | Result |
|---|---|---|
| Database rules (constraints, triggers, RLS) | `npm run test:db` — 45 automated tests on all migrations in in-memory PostgreSQL | **45 / 45 pass** |
| Security: crafted API requests against the live database | 43 attack attempts as visitor, landlord and admin | **43 blocked, 0 leaked** |
| Public site flows | Browser end-to-end (Playwright) | **All pass** |
| Landlord dashboard flows | Browser end-to-end, full property lifecycle | **All pass** |
| Admin dashboard flows | Browser end-to-end, every moderation path | **29 / 29 pass** |
| Role routing | 19 pages × 3 roles (visitor, landlord, admin) | **57 / 57 correct** |
| Accessibility | axe-core (WCAG 2.0/2.1/2.2 A + AA) on 25 pages + manual keyboard tests | **0 violations** after fixes |
| Responsive | 22 pages × 390 / 768 / 1280 px | **No sideways scroll** |
| Reduced motion | Pages with `prefers-reduced-motion: reduce` | **Content fully visible, no motion** |
| Code quality | ESLint + TypeScript (`npm run check`) + production build | **Clean** |

## 1. Database tests (`supabase/tests/`)

Run: `npm run test:db`. Replays every migration and the seed into a fresh in-memory PostgreSQL (PGlite), then acts as different users. Highlights:

- Signup always creates a **landlord**, even when the browser sends `role: admin`.
- Landlords cannot see or edit other landlords' properties, rooms, occupants, payments, or inquiries.
- Landlords cannot publish, feature, or mark their own listings as samples; content edits on a live listing send it back to review.
- Room capacity is enforced; room status follows occupants; manual "unavailable" is respected.
- Inquiry/report spam limits (4th message from the same contact within an hour is refused).
- Storage: uploads only into the landlord's own `{landlord}/{property}/` folder.
- Suspending a landlord hides all their listings.
- `samples.sql` runs cleanly and is safe to re-run.

## 2. Security test (live, crafted requests)

Requests sent directly to the Supabase API with the public key, bypassing the website:

| Actor | Attempts | Examples (all refused) |
|---|---|---|
| Visitor | 17 | read profiles/occupants/payments/inquiries/reports/announcements; create, edit or delete listings; change room prices; send an inquiry pre-marked "resolved"; upload files; list another landlord's storage folder |
| Landlord | 22 | promote self to admin; change own account status; read other landlords' drafts, occupants, payments, inquiries; edit/delete their listings; add rooms or occupants to their property; self-publish, self-feature, mark as sample, transfer ownership; post announcements; upload into another landlord's folder |
| Admin | 4 | change any role through the app; suspend self; hard-delete a listing; delete a report (evidence is preserved) |

## 3. Functional end-to-end tests (browser)

**Public:** search by name/barangay; filters (price range, barangay, room type, amenities, open slots); sorting; invalid URL values ignored safely; property page (gallery viewer, rooms and prices, open slots, sample badge); share → copy link; inquiry validation, success, and rate limit; report validation and success; friendly "not available" page for unknown listings; mobile menu and filter sheet.

**Auth:** registration validation (phone format, password match); register → dashboard; wrong password → generic error; `?next=` cannot send a landlord into `/admin`; logout; logged-in users skip login/register; admin lands on `/admin`.

**Landlord:** create property (validation); cannot submit without rooms; add/edit rooms; photo upload (non-image rejected, cover change, delete removes file and row); submit → admin approves → public immediately; contact edit stays live; renaming shows a confirmation and returns the listing to review; occupants (room availability updates); payments ("paid" needs a date; mark paid); inquiry inbox and status; cannot open another landlord's property; profile update; password change requires the current password.

**Admin:** approval queue; reject requires a reason (shown to landlord); approve; feature → homepage; suspend listing (landlord cannot undo) → reinstate; report review → resolve with note (resolver recorded); announcements publish/unpublish/delete (landlord visibility verified); suspend landlord account (listings hidden, suspension notice) → reactivate; property search + status filter; landlords cannot reach `/admin`, visitors are sent to login.

## 4. Accessibility

Automated: axe-core with WCAG 2.0, 2.1 and 2.2 A/AA rules on 25 pages (public, landlord, admin).
Manual keyboard tests: skip link is the first Tab stop on every page; search and forms work with Enter; dialogs trap focus, close with Escape, and return focus to their opener; menus open and close from the keyboard; Tab reaches the footer with no traps; login works without a mouse.

### Issues found and fixed in Phase 7

| Issue | Standard | Fix |
|---|---|---|
| No "skip to main content" link | WCAG 2.4.1 Bypass Blocks | Added to every page, visible on focus |
| Gallery viewer returned focus to the top of the page on close | WCAG 2.4.3 Focus Order | Focus returns to the button that opened it |
| Small hero label at 4.45:1 contrast | WCAG 1.4.3 Contrast (4.5:1) | Uses the primary colour (8.4:1) |
| `<dl>` without term/value pairs on admin review page | WCAG 1.3.1 Info and Relationships | Changed to a list |
| Hero stuck at 40% opacity for reduced-motion users | WCAG 2.3.3 / readability | Same markup on server and client; CSS shows it fully for reduced motion |

### Issues found and fixed in earlier phases

Content hidden until scrolled into view (invisible without JavaScript); prices wrapping in cards; dashboard table actions off-screen on phones; early photo selection lost before the page was interactive; photo deletion silently failing (missing storage read policy); two triggers mishandling SQL Editor inserts.

## 5. Known limitations

- A listing URL that doesn't exist shows the friendly "not available" page with HTTP 200 (plus a `noindex` tag) instead of 404, because the page streams before the listing is looked up.
- Touch targets meet WCAG 2.2 AA (24 px minimum); some small buttons are below the 44 px AAA guideline. Planned for the design pass.
- Email confirmation is off for the academic deployment (documented in `docs/setup.md`).

## How to re-run

```bash
npm run check      # lint + types
npm run test:db    # 45 database tests
npm run build      # production build
```
