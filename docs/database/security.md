# Database Security: Roles, RLS, Triggers

## Three layers of protection

| Layer | Where | Role |
|---|---|---|
| 1. UI | React components | Hides links/buttons a user can't use. **Convenience only.** |
| 2. Server | `src/proxy.ts`, `RoleGuard`, `requireRole()`, Server Actions + Zod | Redirects and validates on the server. Role read from `profiles`, never from the browser. |
| 3. Database | GRANTs, RLS policies, triggers, constraints | **The real guarantee.** Holds even for hand-crafted API requests using the public key. |

## Database roles

| Postgres role | Who | Notes |
|---|---|---|
| `anon` | Public visitor (no login) | Uses the publishable key |
| `authenticated` | Logged-in admin or landlord | Distinguished by `profiles.role` via helper functions |
| `service_role` | Not used by the app | Its key is never placed in the codebase |

## Helper functions (SECURITY DEFINER, `search_path = ''`)

| Function | Returns |
|---|---|
| `is_admin()` | Current user is an **active** admin |
| `is_active_landlord()` | Current user is an **active** landlord (false when suspended) |
| `owns_property(id)`, `owns_room(id)`, `owns_occupant(id)` | Current active landlord owns the record |
| `is_public_property(id)` | Published, not archived, owner not suspended |
| `room_active_occupant_count(id)` | A number only — used for "slots left" |

## Access matrix (GRANT + RLS)

| Table | Visitor (`anon`) | Landlord | Admin |
|---|---|---|---|
| profiles | ✗ | read/update own name & phone | read all; suspend/reactivate landlords |
| barangays, room_types, amenities | read | read | read/write |
| properties | read public | create/read/update own; delete never-published drafts | read all; publish/reject/suspend/feature |
| property_photos | read for public listings | manage own (own folder only) | read all; delete |
| property_amenities | read for public listings | manage own | read all |
| rooms | read for public listings (not archived) | manage own | read all |
| occupants, payment_records | ✗ | manage own | read all |
| inquiries | **insert only** (6 form columns, public listing) | read own; update **status only** | read all |
| reports | **insert only** (4 form columns, public listing) | ✗ | read; update status/note |
| announcements | ✗ | read published | full |
| public_property_listings (view) | read | read | read |
| storage `property-photos` | view by URL only | upload/list/delete in `{own id}/{own property}/` | list/delete all |

## Business rules enforced by triggers

| Rule | Trigger / function |
|---|---|
| Signup always creates role `landlord` | `handle_new_user` |
| Only admins change account status; nobody changes roles via the API | `protect_profile_fields` |
| New properties are drafts owned by the creator | `prepare_new_property` |
| Landlord status moves limited to submit/withdraw/hide; content edits on a published listing → `pending`; leaving `published` unfeatures; slug frozen after first publish | `enforce_property_workflow` |
| Photo changes on a published listing → `pending`; max 10 photos | `photos_changed_send_to_review`, `enforce_photo_limit` |
| Room capacity; no move-in to unavailable/archived rooms; status auto-sync | `enforce_room_capacity`, `occupants_sync_room_status`, `enforce_room_rules` |
| Inquiry room must belong to the property; spam rate limits | `prepare_inquiry`, `prepare_report` |
| Report resolver and time recorded | `track_report_resolution` |

## Admin provisioning (no public admin signup)

1. Register normally at `/register` (creates a landlord).
2. In Supabase SQL Editor (runs as the database owner):
   ```sql
   update public.profiles set role = 'admin' where email = 'your-admin-email@example.com';
   ```
3. Log out and back in → you land on `/admin`.

Role changes are rejected for every API user; only the database owner can run step 2.

## How it is tested

- `npm run test:db` — 42 automated scenarios against all migrations in an in-memory PostgreSQL.
- Live checks against the Supabase project (Phase 3): anonymous access, landlord isolation, storage folders.
