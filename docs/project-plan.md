# Abodee — Project Plan (Phase 1)

> Status: **Awaiting approval** · Last updated: 2026-12-02
> Abodee is a multi-landlord boarding house listing and management system for **Mati City, Davao Oriental, Philippines**.

---

## 1. Finalized Requirements

### 1.1 Roles

| Actor | Account? | Summary |
|---|---|---|
| **Admin** | Yes (provisioned manually via SQL) | Moderates listings, manages landlords, reviews reports, posts announcements, features listings. |
| **Landlord** | Yes (self-registration, immediate access, no email verification) | Manages own properties, rooms, photos, occupants, inquiries, payment records, profile. |
| **Public visitor** | No | Browses/searches published listings, submits inquiries and reports. |

There is **no tenant role**. Occupants are records kept by landlords, not users.

### 1.2 Decisions made during consultation

| # | Topic | Decision |
|---|---|---|
| 1 | Who pays (payments) | New `occupants` table; payments link to an occupant. Occupants are records only, never accounts. |
| 2 | Landlord onboarding | Immediate dashboard access after signup, **no email confirmation** (academic deployment; documented as "enable for production"). Signup always creates role `landlord`. |
| 3 | Editing a published listing | **Split by field.** Name, description, address, house rules, and photos → listing returns to `pending`. Rooms, prices, availability, contact details, amenities → live immediately. Enforced by database triggers. |
| 4 | Announcements | **Landlords only**, shown on the landlord dashboard. |
| 5 | Featured listings | **Admin-curated** `is_featured` flag; only published listings can be featured; auto-unfeatured when a listing leaves `published`. |
| 6 | Deleting | **Soft delete (archive)** when history exists; hard delete only for records with no related history (enforced by `ON DELETE RESTRICT`). Restored properties return as `draft`. |
| 7 | Location | Single city: **Mati City, Davao Oriental**. Location = **barangay** (lookup table, 26 barangays, verified against PSGC before seeding) + street address. City/province are a site-wide constant. "Open in Google Maps" link, no embedded map. Currency ₱ (PHP). |
| 8 | Pricing | Each room is `per_room` or `per_bed`. Room types: `single`, `shared`, `bedspace`, `studio` (lookup table). Room status auto-syncs with occupant count. |
| 9 | Public contact info | Per-property optional fields (contact name, phone, email, Facebook/Messenger link). `profiles` has **no** public read access. |
| 10 | Domain | Free Vercel URL. Listing URLs: `/properties/{slug}`. Slugs are unique and frozen after first publish. |
| 11 | Spam protection | Honeypot field + server-side Zod validation + length limits + database rate-limit trigger. No CAPTCHA/API keys. |
| 12 | Photos | ≤ 10 per property, JPG/PNG/WebP, ≤ 5 MB, one cover photo. Public bucket, per-landlord folders, ownership-checked storage policies. |
| 13 | Recent activity | Derived from timestamps of existing tables (no log table). |
| 14 | Reports | Fixed reasons + description; statuses `open / reviewed / resolved / dismissed`; admin resolution note. |
| 15 | Rejection / suspension | A moderation note is **required** (CHECK constraint) and shown to the landlord. |
| 16 | Notifications | No emails. Dashboard counters/badges only. |
| 17 | Language | English. |

### 1.3 Out of scope

Online payments, tenant accounts, chat/messaging, reviews and ratings, embedded/interactive maps, email notifications, multiple cities, mobile apps.

---

## 2. Changes to the Original Specification

| Change | Reason |
|---|---|
| **+ `occupants`** | Payments need an identifiable payer; enables per-bed slot counting. |
| **+ `property_photos`** | Many photos per property → separate table (1NF: no arrays of URLs in a column). Also enables "one cover photo" and ordering. |
| **+ `barangays`** (lookup) | Consistent location filtering; avoids spelling variants (3NF). |
| **+ `room_types`** (lookup) | Consistent filter values; admin-extensible. |
| **+ `announcements`** | Required by admin feature; was missing from the table list. |
| `payment_records` links to **occupant** (not room directly) | The room is derivable through the occupant — storing both would be a transitive dependency (violates 3NF). |
| `properties` has **no city/province columns** | Every listing is in Mati City; repeating a constant per row is redundant. |
| Status values use `CHECK` constraints instead of lookup tables | Statuses are fixed by business rules and drive trigger logic; lookup tables are used only where admins may add values (room types, amenities, barangays). |

---

## 3. Architecture

### 3.1 Overview

```
 Browser ──► Next.js on Vercel (App Router)
              │
              ├─ Server Components ── read data (Supabase server client, user's session)
              ├─ Server Actions ───── all mutations: Zod validation + role check + Supabase call
              ├─ proxy (middleware) ─ refreshes session cookie, redirects unauthenticated users
              └─ Client Components ── forms (React Hook Form + Zod), animations (Motion), toasts
              │
              ▼
           Supabase
              ├─ Auth ─────── email/password sessions (cookies via @supabase/ssr)
              ├─ PostgreSQL ─ tables, constraints, triggers, views, RLS on every table
              └─ Storage ──── property-photos bucket with ownership policies
```

### 3.2 Defense in depth (three security layers)

1. **UI layer** — hides links/buttons the user can't use. *Convenience only, not security.*
2. **Server layer** — every Server Action and protected page calls `requireRole('landlord' | 'admin')`, which reads the role **from the database** (never from the browser), and validates input with Zod.
3. **Database layer (the real guarantee)** — RLS policies and triggers. Even a hand-crafted request using the public anon key cannot bypass them.

### 3.3 Key decisions

| Decision | Why |
|---|---|
| Server Actions for mutations (not API routes) | Less boilerplate, input runs on the server, works with progressive enhancement. |
| No service-role key in normal flows | Everything works through the user's own session + RLS. If one admin operation truly needs it, it lives in a `server-only` module and is never imported by client code. |
| Generated TypeScript types from the database schema | Catches column/typo errors at compile time. |
| Public pages read from a database **view** | Public visitors only ever see a curated set of columns. |
| Supabase Cloud (not local Docker) | Simpler for a student setup; migrations still kept as `.sql` files in Git. |

---

## 4. Database Design

### 4.1 Crow's Foot ERD

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "has"
    PROFILES ||--o{ PROPERTIES : "owns"
    PROFILES ||--o{ ANNOUNCEMENTS : "writes (admin)"
    PROFILES |o--o{ REPORTS : "resolves (admin)"
    BARANGAYS ||--o{ PROPERTIES : "locates"
    PROPERTIES ||--o{ PROPERTY_PHOTOS : "has"
    PROPERTIES ||--o{ PROPERTY_AMENITIES : "has"
    AMENITIES ||--o{ PROPERTY_AMENITIES : "used in"
    PROPERTIES ||--o{ ROOMS : "contains"
    ROOM_TYPES ||--o{ ROOMS : "classifies"
    ROOMS ||--o{ OCCUPANTS : "houses"
    OCCUPANTS ||--o{ PAYMENT_RECORDS : "pays"
    PROPERTIES ||--o{ INQUIRIES : "receives"
    ROOMS |o--o{ INQUIRIES : "preferred in"
    PROPERTIES ||--o{ REPORTS : "is reported in"
```

`PROPERTY_AMENITIES` is the junction table implementing the **many-to-many** relationship between properties and amenities.

### 4.2 Tables (summary)

| # | Table | Purpose | Key columns / constraints |
|---|---|---|---|
| 1 | `profiles` | One row per auth user | PK/FK `id → auth.users`; `role` CHECK (`admin`,`landlord`) default `landlord`; `status` CHECK (`active`,`suspended`); `full_name` NOT NULL |
| 2 | `barangays` | Lookup of Mati City barangays | `name` UNIQUE NOT NULL |
| 3 | `room_types` | Lookup of room types | `name` UNIQUE NOT NULL |
| 4 | `amenities` | Lookup of amenities | `name` UNIQUE NOT NULL, `icon` |
| 5 | `properties` | Boarding houses | FK `landlord_id`, FK `barangay_id`; `slug` UNIQUE; `status` CHECK (`draft`,`pending`,`published`,`rejected`,`suspended`); `moderation_note` required when rejected/suspended (CHECK); `is_featured` only when published (CHECK); contact fields optional; `archived_at` |
| 6 | `property_photos` | Property images | FK `property_id`; `storage_path` UNIQUE; one cover per property (partial UNIQUE index); max 10 (trigger) |
| 7 | `property_amenities` | **Junction (M:N)** | Composite PK (`property_id`, `amenity_id`) |
| 8 | `rooms` | Rooms within a property | FK `property_id`, FK `room_type_id`; UNIQUE (`property_id`,`name`); `pricing_type` CHECK (`per_room`,`per_bed`); `monthly_price` CHECK > 0; `capacity` CHECK 1–20; `status` CHECK (`available`,`occupied`,`unavailable`); `archived_at` |
| 9 | `occupants` | People living in a room (records only) | FK `room_id` (RESTRICT); `move_in_date` NOT NULL; `move_out_date` CHECK ≥ move-in; active = `move_out_date IS NULL` |
| 10 | `payment_records` | Internal rent records | FK `occupant_id` (RESTRICT); `amount` CHECK > 0; `period_start`/`period_end` CHECK end ≥ start; `status` CHECK (`paid`,`pending`,`overdue`); `payment_date` required when paid (CHECK) |
| 11 | `inquiries` | Visitor messages | FK `property_id` (RESTRICT); optional FK `room_id` (must belong to the same property — trigger); at least one of email/phone (CHECK); `status` CHECK (`new`,`responded`,`resolved`,`archived`) |
| 12 | `reports` | Listing reports | FK `property_id` (RESTRICT); `reason` CHECK (fixed list); `status` CHECK (`open`,`reviewed`,`resolved`,`dismissed`); optional FK `resolved_by` |
| 13 | `announcements` | Admin → landlord notices | FK `created_by`; `is_published`; `published_at` |

All tables with mutable rows have `created_at` and `updated_at` (maintained by a shared trigger). The full **data dictionary** (every column, type, constraint, description) will be written in Phase 3 alongside the migration, so it matches the real schema exactly.

### 4.3 Indexes (planned)

- `properties (status, archived_at)` — public listing queries
- `properties (landlord_id)`, `rooms (property_id)`, `occupants (room_id)`, `payment_records (occupant_id)`, `inquiries (property_id, status)`, `reports (status)` — foreign keys / dashboard filters
- `properties (barangay_id)`, `rooms (monthly_price)` — filters
- Trigram index on property name for search (if needed after testing)

### 4.4 Advanced SQL objects

| Object | Type | Purpose |
|---|---|---|
| `public_property_listings` | **View** (`security_invoker`) | Published, non-archived properties with barangay name, starting price, pricing type, available slots, cover photo. Public pages read only this. |
| `handle_new_user()` | **Trigger function** | Creates a `profiles` row on signup with role forced to `landlord`. |
| `enforce_property_moderation()` | **Trigger function** | Sends listings back to `pending` on content edits; blocks landlords from changing `status`/`is_featured`/`moderation_note` illegally; auto-unfeatures; freezes slug after publish. |
| `sync_room_status()` | **Trigger function** | Recalculates room status on occupant move-in/out; blocks over-capacity; never overrides manual `unavailable`. |
| `protect_profile_fields()` | **Trigger function** | Only admins may change `role` or `status`. |
| `enforce_submission_rate_limit()` | **Trigger function** | Limits inquiries/reports from the same contact per hour. |
| `is_admin()`, `is_active_landlord()` | **SQL functions** (security definer) | Reused inside RLS policies. |

### 4.5 Normalization summary

A full UNF → 1NF → 2NF → 3NF walkthrough (with an example unnormalized "listing sheet") is in [`docs/database/normalization.md`](database/normalization.md). Key points:

- **UNF:** one big "listing" record with repeating groups (multiple rooms, photos, amenities, occupants, payments per property).
- **1NF:** repeating groups split into their own tables (`rooms`, `property_photos`, `property_amenities`, `occupants`, `payment_records`); atomic columns.
- **2NF:** `property_amenities` has a composite key; amenity name depends only on `amenity_id` → moved to `amenities`.
- **3NF:** transitive dependencies removed: barangay name → `barangays`; room type label → `room_types`; payment → room is derived via occupant; city/province removed (constant).

### 4.6 RLS access matrix

| Table | Public (anon) | Landlord | Admin |
|---|---|---|---|
| `profiles` | — | read/update **own** (not role/status) | read all; update status |
| `barangays`, `room_types`, `amenities` | read | read | full |
| `properties` | read published & not archived | CRUD **own** | read all; update status/featured/note |
| `property_photos`, `property_amenities` | read for published | CRUD for **own** properties | read all; delete |
| `rooms` | read for published, not archived | CRUD for **own** properties | read all |
| `occupants`, `payment_records` | — | CRUD for **own** properties | read all |
| `inquiries` | **insert only** (published property, status `new`) | read/update status for **own** properties | read all |
| `reports` | **insert only** | — | full |
| `announcements` | — | read published | full |

Suspended landlords: helper functions return false, so all landlord policies stop working, and their properties are hidden from the public.

---

## 5. Page Structure

### Public
| Route | Page |
|---|---|
| `/` | Homepage: hero, search, featured, recently added, how it works, footer |
| `/properties` | Listings with search, filters (barangay, price range, room type, amenities, availability), sorting |
| `/properties/[slug]` | Details: gallery, info, amenities, rules, rooms, contact, inquiry form, share, report |
| `/login`, `/register` | Landlord auth |

### Landlord (`/dashboard`)
| Route | Page |
|---|---|
| `/dashboard` | Overview + announcements |
| `/dashboard/properties` | My properties (filter: active/archived) |
| `/dashboard/properties/new` | Add property |
| `/dashboard/properties/[id]` | Edit property (tabs: Details · Photos · Amenities · Rooms) |
| `/dashboard/occupants` | Occupants across properties |
| `/dashboard/inquiries` | Inquiries |
| `/dashboard/payments` | Payment records |
| `/dashboard/profile` | Profile & password |

### Admin (`/admin`)
| Route | Page |
|---|---|
| `/admin` | Overview |
| `/admin/landlords`, `/admin/landlords/[id]` | Landlord list / detail |
| `/admin/properties`, `/admin/properties/[id]` | All properties / detail + actions |
| `/admin/approvals` | Pending listings queue |
| `/admin/reports` | Reports |
| `/admin/announcements` | Announcements |

---

## 6. Folder Structure

```
abodee/
├─ docs/                        # Technical documentation (this file, ERD, data dictionary, checklist)
├─ supabase/
│  ├─ migrations/               # Versioned SQL: tables, constraints, functions, triggers, RLS, storage
│  ├─ seed.sql                  # Lookup data (barangays, room types, amenities) + clearly-labelled sample data
│  └─ tests/                    # SQL scripts that verify RLS behaviour per role
├─ public/                      # Static assets (logo, og image)
└─ src/
   ├─ app/
   │  ├─ (public)/              # Public layout: navbar + footer
   │  │  ├─ page.tsx
   │  │  └─ properties/ (page.tsx, [slug]/page.tsx)
   │  ├─ (auth)/                # login, register
   │  ├─ dashboard/             # Landlord area (layout with sidebar, role guard)
   │  ├─ admin/                 # Admin area (layout with sidebar, role guard)
   │  ├─ layout.tsx · globals.css · not-found.tsx
   ├─ components/
   │  ├─ ui/                    # shadcn/ui primitives (generated)
   │  ├─ shared/                # Logo, PageHeader, EmptyState, StatusBadge, ConfirmDialog, StatCard
   │  ├─ public/                # PropertyCard, SearchBar, FilterPanel, Gallery, InquiryForm
   │  ├─ dashboard/             # Landlord-specific components
   │  └─ admin/                 # Admin-specific components
   ├─ server/
   │  ├─ actions/               # Server Actions grouped by domain (properties.ts, rooms.ts, …)
   │  └─ queries/               # Server-side read functions
   ├─ lib/
   │  ├─ supabase/              # client.ts (browser), server.ts, proxy.ts (session refresh)
   │  ├─ auth.ts                # getCurrentUser, requireRole
   │  ├─ validations/           # Zod schemas shared by forms and actions
   │  ├─ constants.ts           # Site config (city, province), status labels
   │  └─ utils.ts               # cn(), formatPeso(), slugify()
   ├─ types/database.ts         # Generated from Supabase schema
   └─ proxy.ts                  # Next.js request proxy (session + route protection)
```

Note: the repository is named `my-website`; the app is built at the repo root.

---

## 7. Design System

**Concept: "Rustic earthy"** (palette chosen by the project owner). Warm woods, leather, and forest tones communicate home, comfort, and trustworthiness. To keep the site modern rather than heavy, the layout follows a **60-30-10** rule: ~60% light Birch surfaces, ~30% neutrals (white cards, Sandbox borders), ~10% strong colour (Leather buttons, Cabin Logs highlights).

### 7.1 Palette and roles (contrast measured against Birch `#F6F0E6`; WCAG AA needs ≥ 4.5:1 for body text)

| Name | Hex | Contrast | Role / token |
|---|---|---|---|
| Birch Tree | `#F6F0E6` | — | `background` (page) |
| White | `#FFFFFF` | — | `card`, `popover`, inputs |
| Oak Bark | `#371F17` | 13.5 ✅ | `foreground` (text), public footer |
| Rustic Leather | `#5E3E2E` | 8.4 ✅ | `primary` (buttons, links, focus ring); text on it = Birch |
| Forest Floor | `#403F34` | 9.4 ✅ | Dashboard sidebar background (Birch text) |
| River Blue | `#5F6D6C` | 4.8 ✅ | `muted-foreground`, `secondary`, info badges |
| Evergreen | `#6D6A46` | 4.9 ✅ | `success` (Published, Paid, Available) |
| Cabin Logs | `#936538` | 4.45 ⚠️ | `accent` — icons, large price text, featured star only; **never** small text or button backgrounds |
| Sandbox | `#BDAE8F` | 1.9 ❌ | `border`, dividers, subtle tinted surfaces (decorative only) |
| *Brick (derived)* | `#9A3324` | 6.5 ✅ | `destructive` (Rejected, Overdue, Delete) — added because the palette has no red |
| *Ochre (derived)* | `#8A6216` | 4.8 ✅ | `warning` (Pending) — added because the palette has no amber |

Status badges use a light tint of the status colour as background with the full colour as text.

### 7.2 Other foundations

- **Typography:** *Fraunces* (soft serif) for public-site display headings only; *Plus Jakarta Sans* for all UI and body text. Dashboards use the sans font only.
- **Shape:** 8 px radius (modest, not bubbly); thin borders over heavy shadows.
- **Icons:** Phosphor, "regular" weight everywhere, "fill" only for active states.
- **Motion:** 150–250 ms fades/slides on page sections, cards, dialogs; respects `prefers-reduced-motion`.
- **Dark mode:** not planned (out of scope unless requested).

## 8. Technical Risks

| Risk | Mitigation |
|---|---|
| RLS mistakes (data leak or blocked features) | Write the RLS matrix first (above); SQL test scripts per role in `supabase/tests/`. |
| Views bypassing RLS | Create views with `security_invoker = true`. |
| Public `properties` columns exposure (e.g. `moderation_note`) | Public pages read only the view; column-level grants restrict anon. |
| Role escalation (landlord sets `role = 'admin'`) | `protect_profile_fields` trigger + no client-side role input. |
| Supabase access from the development container | Network/credentials must be set up in Phase 2 (you create the Supabase project; keys go into `.env.local`, never into Git). |
| Free-tier limits (storage 1 GB, paused projects after inactivity) | Image size limits; documented "resume project" step before demos. |
| Orphaned storage files after deleting photos | Delete storage object in the same Server Action that deletes the row. |
| Rapidly changing framework versions (Next.js, Tailwind v4, shadcn) | Pin versions in Phase 2; follow current official docs. |
| Scope creep | Out-of-scope list (§1.3). |

---

## 9. Development Roadmap

Each phase ends with checks and your approval. Planned commits are shown to reach the ≥ 15 meaningful commits requirement.

| Phase | Deliverables | Planned commits |
|---|---|---|
| **1. Planning** | This document | `docs: add project plan` |
| **2. Setup** | Next.js + TS + Tailwind + shadcn/ui + Phosphor + Motion; Supabase clients; env template; design tokens & fonts; base layouts | `chore: scaffold Next.js app` · `feat: configure design system` · `feat: add Supabase clients and env setup` |
| **3. Database & Auth** | Migrations (tables, constraints, indexes, triggers, view, RLS, storage); seed; register/login/logout; route protection; RLS tests; ERD, data dictionary, normalization docs | `feat(db): core schema` · `feat(db): triggers and view` · `feat(db): RLS and storage policies` · `feat(auth): landlord registration and login` · `docs: database documentation` |
| **4. Public site** | Homepage, listings + search/filters, detail page, inquiry form, report form, share links | `feat(public): homepage` · `feat(public): listings search and filters` · `feat(public): property details and sharing` · `feat(public): inquiries and reports` |
| **5. Landlord dashboard** | Overview, properties CRUD, photos, amenities, rooms, occupants, inquiries, payments, profile | ~5 commits (one per feature area) |
| **6. Admin dashboard** | Overview, landlords, properties, approvals, featuring, reports, announcements | ~4 commits |
| **7. Testing & refinement** | CRUD, auth, permission, RLS, upload, responsive tests; bug fixes | `test:`/`fix:` commits |
| **8. Deployment** | Vercel deployment, production env, production Supabase config, smoke test | `chore: deployment configuration` · `docs: deployment guide` |

### Development checklist

- [x] Phase 1 — Planning & architecture
- [x] Phase 2 — Project setup
- [x] Phase 3 — Database & authentication
- [x] Phase 4 — Public website
- [x] Phase 5 — Landlord dashboard
- [ ] Phase 6 — Admin dashboard
- [ ] Phase 7 — Testing & refinement
- [ ] Phase 8 — Deployment
