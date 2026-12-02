# Data Dictionary

Database: Supabase PostgreSQL · Schema: `public` · Source of truth: `supabase/migrations/`

**Legend:** PK = primary key · FK = foreign key · NN = NOT NULL · UQ = unique · CK = CHECK constraint
All `timestamptz` values are stored in UTC. `created_at` / `updated_at` default to `now()`; `updated_at` is maintained by the `set_updated_at` trigger.

---

## 1. `profiles`
Application profile and role for each authenticated user (admin or landlord). Created automatically by the `on_auth_user_created` trigger.

| Column | Type | Null | Default | Constraints | Description |
|---|---|---|---|---|---|
| id | uuid | NN | — | PK, FK → `auth.users.id` (CASCADE) | Same id as the Supabase Auth user |
| email | text | NN | — | | Copy of the login email, kept in sync by trigger (see normalization §5) |
| full_name | text | NN | — | CK 2–100 chars | Landlord or admin name |
| phone | text | | — | CK PH mobile format | Private contact number |
| role | text | NN | `'landlord'` | CK `admin`, `landlord` | Never set from the browser; admins are promoted via SQL |
| status | text | NN | `'active'` | CK `active`, `suspended` | Suspended users lose all landlord access |
| created_at / updated_at | timestamptz | NN | `now()` | | Audit timestamps |

## 2. `barangays` (lookup)
| Column | Type | Null | Default | Constraints | Description |
|---|---|---|---|---|---|
| id | smallint | NN | identity | PK | |
| name | text | NN | — | UQ, CK 2–80 chars | Barangay of Mati City, e.g. "Dahican" |

## 3. `room_types` (lookup)
| Column | Type | Null | Default | Constraints | Description |
|---|---|---|---|---|---|
| id | smallint | NN | identity | PK | |
| code | text | NN | — | UQ, CK `^[a-z_]{2,30}$` | Machine name: `single`, `shared`, `bedspace`, `studio` |
| label | text | NN | — | UQ | Display name, e.g. "Bedspace" |

## 4. `amenities` (lookup)
| Column | Type | Null | Default | Constraints | Description |
|---|---|---|---|---|---|
| id | smallint | NN | identity | PK | |
| name | text | NN | — | UQ, CK 2–60 chars | e.g. "Wi-Fi", "Private CR" |
| icon | text | NN | `'Check'` | | Phosphor icon name shown in the UI |

## 5. `properties`
A boarding house listing owned by one landlord.

| Column | Type | Null | Default | Constraints | Description |
|---|---|---|---|---|---|
| id | uuid | NN | `gen_random_uuid()` | PK | |
| landlord_id | uuid | NN | — | FK → `profiles.id` (RESTRICT) | Owner; forced to the logged-in user on insert |
| barangay_id | smallint | NN | — | FK → `barangays.id` (RESTRICT) | Location |
| name | text | NN | — | CK 3–120 chars | Listing name |
| slug | text | NN | (trigger) | UQ, CK URL-safe | Public URL part: `/properties/{slug}`; frozen after first publish |
| description | text | NN | — | CK 20–5000 chars | |
| street_address | text | NN | — | CK 3–200 chars | Purok/street/landmark |
| house_rules | text | | — | CK ≤ 3000 chars | |
| contact_name | text | | — | CK ≤ 100 chars | Public contact for this listing |
| contact_phone | text | | — | CK PH mobile format | Public contact for this listing |
| contact_email | text | | — | CK email format | Public contact for this listing |
| facebook_url | text | | — | CK facebook.com / fb.com / m.me URL | Messenger/Facebook link |
| status | text | NN | `'draft'` | CK `draft`, `pending`, `published`, `rejected`, `suspended` | Listing workflow state |
| moderation_note | text | | — | CK required when rejected/suspended | Admin's reason, shown to the landlord |
| is_featured | boolean | NN | `false` | CK only when published & not archived | Admin-curated homepage feature |
| submitted_at | timestamptz | | — | | Last time sent for review |
| published_at | timestamptz | | — | | First time the listing went public |
| archived_at | timestamptz | | — | | Soft delete; NULL = active |
| created_at / updated_at | timestamptz | NN | `now()` | | |

## 6. `property_photos`
| Column | Type | Null | Default | Constraints | Description |
|---|---|---|---|---|---|
| id | uuid | NN | `gen_random_uuid()` | PK | |
| property_id | uuid | NN | — | FK → `properties.id` (CASCADE) | |
| storage_path | text | NN | — | UQ | `{landlord_id}/{property_id}/{file}` in bucket `property-photos` |
| is_cover | boolean | NN | `false` | Partial UQ: one cover per property | |
| sort_order | smallint | NN | `0` | CK ≥ 0 | Gallery order |
| created_at | timestamptz | NN | `now()` | | Max 10 photos per property (trigger) |

## 7. `property_amenities` (junction — many-to-many)
| Column | Type | Null | Default | Constraints | Description |
|---|---|---|---|---|---|
| property_id | uuid | NN | — | PK (composite), FK → `properties.id` (CASCADE) | |
| amenity_id | smallint | NN | — | PK (composite), FK → `amenities.id` (RESTRICT) | |

## 8. `rooms`
| Column | Type | Null | Default | Constraints | Description |
|---|---|---|---|---|---|
| id | uuid | NN | `gen_random_uuid()` | PK | |
| property_id | uuid | NN | — | FK → `properties.id` (CASCADE) | |
| room_type_id | smallint | NN | — | FK → `room_types.id` (RESTRICT) | |
| name | text | NN | — | CK 1–60 chars; UQ per property (active rooms) | e.g. "Room 3" |
| description | text | | — | CK ≤ 1000 chars | |
| pricing_type | text | NN | — | CK `per_room`, `per_bed` | Whether the price is for the room or per person |
| monthly_price | numeric(10,2) | NN | — | CK > 0 and < 1,000,000 | Pesos per month |
| capacity | smallint | NN | — | CK 1–20 | Max occupants |
| status | text | NN | `'available'` | CK `available`, `occupied`, `unavailable` | Auto-synced with occupants; manual `unavailable` respected |
| archived_at | timestamptz | | — | | Soft delete |
| created_at / updated_at | timestamptz | NN | `now()` | | |

## 9. `occupants`
People living in a room. Records only — occupants never log in.

| Column | Type | Null | Default | Constraints | Description |
|---|---|---|---|---|---|
| id | uuid | NN | `gen_random_uuid()` | PK | |
| room_id | uuid | NN | — | FK → `rooms.id` (RESTRICT) | |
| full_name | text | NN | — | CK 2–100 chars | |
| contact_phone | text | | — | CK PH mobile format | |
| notes | text | | — | CK ≤ 500 chars | |
| move_in_date | date | NN | — | | |
| move_out_date | date | | — | CK ≥ move_in_date | NULL = currently living there |
| created_at / updated_at | timestamptz | NN | `now()` | | Capacity enforced by trigger |

## 10. `payment_records`
Internal rent records. **Not** an online payment gateway.

| Column | Type | Null | Default | Constraints | Description |
|---|---|---|---|---|---|
| id | uuid | NN | `gen_random_uuid()` | PK | |
| occupant_id | uuid | NN | — | FK → `occupants.id` (RESTRICT) | Payer (room derived through occupant) |
| amount | numeric(10,2) | NN | — | CK > 0 and < 1,000,000 | Pesos |
| period_start | date | NN | — | | Rental period covered |
| period_end | date | NN | — | CK ≥ period_start | |
| status | text | NN | `'pending'` | CK `paid`, `pending`, `overdue` | |
| payment_date | date | | — | CK required when `paid` | |
| notes | text | | — | CK ≤ 500 chars | |
| created_at / updated_at | timestamptz | NN | `now()` | | |

## 11. `inquiries`
| Column | Type | Null | Default | Constraints | Description |
|---|---|---|---|---|---|
| id | uuid | NN | `gen_random_uuid()` | PK | |
| property_id | uuid | NN | — | FK → `properties.id` (RESTRICT) | Must be a public listing (RLS) |
| room_id | uuid | | — | FK → `rooms.id` (SET NULL) | Optional preference; must belong to the property (trigger) |
| full_name | text | NN | — | CK 2–100 chars | Visitor name |
| email | text | | — | CK email format | |
| phone | text | | — | CK PH mobile format | At least one of email/phone (CK) |
| message | text | NN | — | CK 10–2000 chars | |
| status | text | NN | `'new'` | CK `new`, `responded`, `resolved`, `archived` | Only status is editable by landlords |
| created_at / updated_at | timestamptz | NN | `now()` | | Rate-limited by trigger |

## 12. `reports`
| Column | Type | Null | Default | Constraints | Description |
|---|---|---|---|---|---|
| id | uuid | NN | `gen_random_uuid()` | PK | |
| property_id | uuid | NN | — | FK → `properties.id` (RESTRICT) | |
| reason | text | NN | — | CK `misleading_info`, `fake_listing`, `inappropriate_content`, `scam_suspected`, `other` | |
| description | text | NN | — | CK 10–2000 chars | |
| reporter_email | text | | — | CK email format | Optional |
| status | text | NN | `'open'` | CK `open`, `reviewed`, `resolved`, `dismissed` | |
| resolution_note | text | | — | CK ≤ 1000 chars | Admin's note |
| resolved_by | uuid | | — | FK → `profiles.id` (SET NULL) | Set by trigger |
| resolved_at | timestamptz | | — | | Set by trigger |
| created_at / updated_at | timestamptz | NN | `now()` | | |

## 13. `announcements`
| Column | Type | Null | Default | Constraints | Description |
|---|---|---|---|---|---|
| id | uuid | NN | `gen_random_uuid()` | PK | |
| title | text | NN | — | CK 3–150 chars | |
| body | text | NN | — | CK 1–5000 chars | |
| is_published | boolean | NN | `false` | | Visible to landlords when true |
| published_at | timestamptz | | — | | Set by trigger |
| created_by | uuid | NN | — | FK → `profiles.id` (RESTRICT) | Admin author (set by trigger) |
| created_at / updated_at | timestamptz | NN | `now()` | | |

---

## View: `public_property_listings`
Read-only, `security_invoker = true` (respects the caller's RLS). One row per publicly visible property.

| Column | Description |
|---|---|
| id, slug, name, description, street_address, barangay_id, is_featured, published_at | From `properties` |
| barangay_name | From `barangays` |
| cover_photo_path | Cover photo, or first photo if none marked |
| starting_price, starting_pricing_type | Cheapest active room and whether it is per room or per bed |
| max_price | Most expensive active room |
| available_rooms | Active rooms with status `available` |
| available_slots | Open beds (per-bed rooms) + 1 per available per-room room |
| amenity_ids, room_type_ids | Arrays used by search filters |

## Storage bucket: `property-photos`
Public read · 5 MB per file · `image/jpeg`, `image/png`, `image/webp` · path `{landlord_id}/{property_id}/{file}`.
