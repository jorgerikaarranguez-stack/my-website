# Normalization: UNF → 1NF → 2NF → 3NF

This walkthrough starts from how a landlord might keep records in one big spreadsheet and shows how each normal form leads to Abodee's final schema. All example data is **fictional**.

---

## 1. Unnormalized form (UNF)

One row per boarding house, with everything crammed in:

| landlord_name | landlord_email | property | barangay | rooms | amenities | photos | occupants & payments |
|---|---|---|---|---|---|---|---|
| Ana Cruz | ana@example.com | Casa Mia | Dahican | Room 1 (Bedspace, ₱1,500/head, 4 beds); Room 2 (Studio, ₱4,500/room, 2) | Wi-Fi, Private CR, CCTV | a.jpg, b.jpg | Ben (Room 1): Dec ₱1,500 paid, Jan ₱1,500 pending; Carla (Room 1): Dec ₱1,500 paid |

**Problems:**
- **Repeating groups:** rooms, amenities, photos, occupants and payments are lists inside a single cell.
- **Non-atomic values:** "Room 1 (Bedspace, ₱1,500/head, 4 beds)" packs five facts into one value.
- Impossible to query reliably (e.g. "all rooms under ₱2,000 with Wi-Fi").

---

## 2. First Normal Form (1NF)

**Rule:** every column holds a single atomic value, there are no repeating groups, and each row is uniquely identifiable.

Repeating groups are split into their own rows, each with a key:

**PROPERTY_ROOM_AMENITY (1NF example)**

| property_id | room_name | room_type | pricing_type | price | capacity | amenity_name | landlord_name | landlord_email | barangay |
|---|---|---|---|---|---|---|---|---|---|
| P1 | Room 1 | Bedspace | per_bed | 1500 | 4 | Wi-Fi | Ana Cruz | ana@example.com | Dahican |
| P1 | Room 1 | Bedspace | per_bed | 1500 | 4 | Private CR | Ana Cruz | ana@example.com | Dahican |
| P1 | Room 2 | Studio | per_room | 4500 | 2 | Wi-Fi | Ana Cruz | ana@example.com | Dahican |
| … | | | | | | | | | |

Photos, occupants and payments get the same treatment (one row per photo / occupant / payment).

Values are now atomic, but there is **massive redundancy**: landlord and barangay details repeat on every row, and room details repeat for every amenity. An update to Ana's email must change many rows (**update anomaly**); a room can't be stored until it has an amenity (**insertion anomaly**).

---

## 3. Second Normal Form (2NF)

**Rule:** in 1NF, and every non-key column depends on the **whole** primary key (no partial dependencies). This matters for tables with composite keys.

The 1NF table's key is effectively (property_id, room_name, amenity_name). Partial dependencies:

| Column(s) | Depends only on | Fix |
|---|---|---|
| landlord_name, landlord_email, barangay | property_id | → **properties** table |
| room_type, pricing_type, price, capacity | (property_id, room_name) | → **rooms** table |
| amenity (name) | amenity_name alone | → **amenities** table |
| the pairing itself | (property_id, amenity_id) | → **property_amenities** junction (no other columns) |

Result after 2NF:
- `properties(property_id, landlord_name, landlord_email, name, barangay, …)`
- `rooms(room_id, property_id, room_type, pricing_type, price, capacity, …)`
- `amenities(amenity_id, name)`
- `property_amenities(property_id, amenity_id)` ← **many-to-many**: one property has many amenities; one amenity belongs to many properties.
- `property_photos(photo_id, property_id, path, …)`
- `occupants(occupant_id, room_id, name, …)`
- `payment_records(payment_id, occupant_id, room_id, amount, …)`

---

## 4. Third Normal Form (3NF)

**Rule:** in 2NF, and no non-key column depends on **another non-key column** (no transitive dependencies).

| Transitive dependency | Why it's a problem | Fix in Abodee |
|---|---|---|
| properties: landlord_id → landlord_name, landlord_email | Landlord details belong to the landlord, not the property | `profiles` table; `properties.landlord_id` FK |
| properties: barangay name → (spelling, future attributes) | "Dahican" / "dahican" / "Dahican " variants break filters | `barangays` lookup; `properties.barangay_id` FK |
| rooms: room type code → label | Label repeated on every room | `room_types` lookup; `rooms.room_type_id` FK |
| payment_records: occupant_id → room_id | The room is already known through the occupant; storing it too could contradict it | `payment_records` stores only `occupant_id` |
| properties: city, province | Every property is in Mati City, Davao Oriental — a constant, not a fact about the property | Removed; stored once in `src/lib/constants.ts` |

### Final 3NF schema (13 tables)

```
profiles(id PK, email, full_name, phone, role, status)
barangays(id PK, name UQ)
room_types(id PK, code UQ, label UQ)
amenities(id PK, name UQ, icon)
properties(id PK, landlord_id FK, barangay_id FK, name, slug UQ, description, street_address,
           house_rules, contact_*, status, moderation_note, is_featured, timestamps)
property_photos(id PK, property_id FK, storage_path UQ, is_cover, sort_order)
property_amenities(property_id PK/FK, amenity_id PK/FK)          ← junction (M:N)
rooms(id PK, property_id FK, room_type_id FK, name, pricing_type, monthly_price, capacity, status)
occupants(id PK, room_id FK, full_name, contact_phone, move_in_date, move_out_date)
payment_records(id PK, occupant_id FK, amount, period_start, period_end, status, payment_date)
inquiries(id PK, property_id FK, room_id FK?, full_name, email, phone, message, status)
reports(id PK, property_id FK, reason, description, reporter_email, status, resolved_by FK?)
announcements(id PK, created_by FK, title, body, is_published, published_at)
```

---

## 5. Deliberate, controlled exceptions

Good design sometimes keeps a value that *could* be derived. Each exception below is intentional and protected against inconsistency:

| Exception | Why | How consistency is guaranteed |
|---|---|---|
| `profiles.email` copies `auth.users.email` | Admins must list landlord emails, but the `auth` schema must never be exposed to the app | Triggers copy it on signup and on every email change; users cannot edit it (`protect_profile_fields`) |
| `rooms.status` (`occupied`/`available`) could be computed from occupants | Landlords also need a manual `unavailable` state (e.g. repairs), and status is filtered on constantly | `sync_room_status` triggers recalculate it on every occupant change |

Values that are purely derived — starting price, available slots, cover photo — are **not stored**; the `public_property_listings` view computes them on read.
