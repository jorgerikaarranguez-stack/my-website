// Database tests: constraints, triggers, the public view, and RLS permissions.
//
// Replays every migration + the seed into a fresh in-memory PostgreSQL (PGlite)
// and then acts as different users (anonymous visitor, landlords, admin) to prove
// each security rule. Run with:  npm run test:db
//
// All users and listings created here are FICTIONAL test data that only exist
// in memory for the duration of the test run.

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";

const root = join(import.meta.dirname, "..");
const db = new PGlite();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Run one query as a given actor: null = anonymous visitor, else a user id. */
async function as(userId, sql, params = []) {
  await db.exec("begin");
  try {
    await db.query("select set_config('request.jwt.claim.sub', $1, true)", [userId ?? ""]);
    await db.exec(`set local role ${userId ? "authenticated" : "anon"}`);
    const result = await db.query(sql, params);
    await db.exec("commit");
    return result;
  } catch (error) {
    await db.exec("rollback");
    throw error;
  }
}

/** Run as the database owner (like the Supabase SQL Editor). */
const sys = (sql, params = []) => db.query(sql, params);

async function createUser(email, fullName) {
  const { rows } = await sys(
    "insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id",
    [email, JSON.stringify({ full_name: fullName, role: "admin" /* must be ignored */ })],
  );
  return rows[0].id;
}

const rejects = (promise, pattern) => assert.rejects(promise, pattern);

let landlordA, landlordB, admin, barangayId, roomTypeId, propertyId, bedRoomId, wholeRoomId;

// ---------------------------------------------------------------------------
// Setup: stubs → migrations → seed
// ---------------------------------------------------------------------------
before(async () => {
  await db.exec(readFileSync(join(root, "tests/supabase-stubs.sql"), "utf8"));
  const migrationsDir = join(root, "migrations");
  for (const file of readdirSync(migrationsDir).sort()) {
    await db.exec(readFileSync(join(migrationsDir, file), "utf8"));
  }
  await db.exec(readFileSync(join(root, "seed.sql"), "utf8"));

  landlordA = await createUser("test-landlord-a@example.com", "Test Landlord A");
  landlordB = await createUser("test-landlord-b@example.com", "Test Landlord B");
  admin = await createUser("test-admin@example.com", "Test Admin");
  // Admin provisioning: done by the owner through SQL, exactly as documented.
  await sys("update public.profiles set role = 'admin' where id = $1", [admin]);

  barangayId = (await sys("select id from public.barangays where name = 'Dahican'")).rows[0].id;
  roomTypeId = (await sys("select id from public.room_types where code = 'bedspace'")).rows[0].id;
});

// ---------------------------------------------------------------------------
// Seed & signup
// ---------------------------------------------------------------------------
test("seed loads lookup data", async () => {
  const { rows } = await sys(
    "select (select count(*) from public.barangays)::int b, (select count(*) from public.room_types)::int r, (select count(*) from public.amenities)::int a",
  );
  assert.deepEqual(rows[0], { b: 26, r: 4, a: 17 });
});

test("signup always creates a landlord profile, ignoring a role sent by the browser", async () => {
  const { rows } = await sys("select role, status, full_name, email from public.profiles where id = $1", [landlordA]);
  assert.deepEqual(rows[0], {
    role: "landlord",
    status: "active",
    full_name: "Test Landlord A",
    email: "test-landlord-a@example.com",
  });
});

// ---------------------------------------------------------------------------
// Profiles
// ---------------------------------------------------------------------------
test("visitors cannot read any profile", async () => {
  await rejects(as(null, "select * from public.profiles"), /permission denied/);
});

test("landlords see only their own profile", async () => {
  const { rows } = await as(landlordA, "select id from public.profiles");
  assert.deepEqual(rows.map((r) => r.id), [landlordA]);
});

test("landlords cannot make themselves admin or change their status", async () => {
  await rejects(
    as(landlordA, "update public.profiles set role = 'admin' where id = $1", [landlordA]),
    /permission denied/, // role column is not even granted
  );
  await rejects(
    as(landlordA, "update public.profiles set status = 'suspended' where id = $1", [landlordA]),
    /Only administrators/,
  );
});

test("landlords can update their own name and phone", async () => {
  const r = await as(landlordA, "update public.profiles set phone = '09171234567' where id = $1", [landlordA]);
  assert.equal(r.affectedRows, 1);
});

test("admins see all profiles", async () => {
  const { rows } = await as(admin, "select id from public.profiles");
  assert.equal(rows.length, 3);
});

// ---------------------------------------------------------------------------
// Properties & workflow
// ---------------------------------------------------------------------------
test("a new property is always a draft owned by its creator", async () => {
  const { rows } = await as(
    landlordA,
    `insert into public.properties
       (landlord_id, barangay_id, name, description, street_address, status, is_featured, slug)
     values ($1, $2, 'Casa Mia — Dahican!', 'A quiet boarding house near the beach and the university.', 'Purok 3', 'published', false, 'x')
     returning id, landlord_id, status, slug`,
    [landlordA, barangayId],
  );
  propertyId = rows[0].id;
  assert.equal(rows[0].status, "draft");
  assert.equal(rows[0].landlord_id, landlordA);
  assert.equal(rows[0].slug, "casa-mia-dahican");
});

test("a landlord cannot create a property for someone else (owner is taken from the session)", async () => {
  const { rows } = await as(
    landlordB,
    `insert into public.properties (landlord_id, barangay_id, name, description, street_address)
     values ($1, $2, 'Not Mine', 'Trying to create a listing for another landlord.', 'Somewhere')
     returning id, landlord_id`,
    [landlordA, barangayId],
  );
  assert.equal(rows[0].landlord_id, landlordB); // the browser-supplied owner was ignored
  // A never-published draft can be hard-deleted by its owner.
  const del = await as(landlordB, "delete from public.properties where id = $1", [rows[0].id]);
  assert.equal(del.affectedRows, 1);
});

test("duplicate names get a unique slug", async () => {
  const { rows } = await as(
    landlordB,
    `insert into public.properties (landlord_id, barangay_id, name, description, street_address)
     values ($1, $2, 'Casa Mia Dahican', 'Another landlord using a very similar name.', 'Purok 5')
     returning slug`,
    [landlordB, barangayId],
  );
  assert.equal(rows[0].slug, "casa-mia-dahican-2");
});

test("landlords cannot see or edit another landlord's property", async () => {
  const seen = await as(landlordB, "select id from public.properties where id = $1", [propertyId]);
  assert.equal(seen.rows.length, 0);
  const edited = await as(landlordB, "update public.properties set name = 'Hacked' where id = $1", [propertyId]);
  assert.equal(edited.affectedRows, 0);
});

test("visitors cannot see drafts", async () => {
  const { rows } = await as(null, "select id from public.properties");
  assert.equal(rows.length, 0);
});

test("rooms: landlord adds rooms to own property; other landlords cannot", async () => {
  const perBed = await as(
    landlordA,
    `insert into public.rooms (property_id, room_type_id, name, pricing_type, monthly_price, capacity)
     values ($1, $2, 'Room 1', 'per_bed', 1500, 2) returning id`,
    [propertyId, roomTypeId],
  );
  bedRoomId = perBed.rows[0].id;
  const perRoom = await as(
    landlordA,
    `insert into public.rooms (property_id, room_type_id, name, pricing_type, monthly_price, capacity)
     values ($1, $2, 'Room 2', 'per_room', 4500, 3) returning id`,
    [propertyId, roomTypeId],
  );
  wholeRoomId = perRoom.rows[0].id;

  await rejects(
    as(
      landlordB,
      `insert into public.rooms (property_id, room_type_id, name, pricing_type, monthly_price, capacity)
       values ($1, $2, 'Intruder', 'per_room', 100, 1)`,
      [propertyId, roomTypeId],
    ),
    /row-level security/,
  );
});

test("landlords cannot publish their own listing", async () => {
  await rejects(
    as(landlordA, "update public.properties set status = 'published' where id = $1", [propertyId]),
    /cannot change from draft to published/,
  );
});

test("submitting for review sets pending + submitted_at", async () => {
  const { rows } = await as(
    landlordA,
    "update public.properties set status = 'pending' where id = $1 returning status, submitted_at",
    [propertyId],
  );
  assert.equal(rows[0].status, "pending");
  assert.ok(rows[0].submitted_at);
});

test("rejection requires a reason", async () => {
  await rejects(
    as(admin, "update public.properties set status = 'rejected' where id = $1", [propertyId]),
    /moderation_note_required/,
  );
});

test("admin approves; the listing becomes public", async () => {
  await as(admin, "update public.properties set status = 'published' where id = $1", [propertyId]);
  const { rows } = await as(null, "select slug from public.public_property_listings");
  assert.deepEqual(rows.map((r) => r.slug), ["casa-mia-dahican"]);
});

test("public view computes starting price and open slots", async () => {
  const { rows } = await as(
    null,
    "select starting_price, starting_pricing_type, max_price, available_rooms, available_slots, room_type_ids from public.public_property_listings",
  );
  assert.equal(Number(rows[0].starting_price), 1500);
  assert.equal(rows[0].starting_pricing_type, "per_bed");
  assert.equal(Number(rows[0].max_price), 4500);
  assert.equal(rows[0].available_rooms, 2);
  assert.equal(rows[0].available_slots, 3); // 2 beds + 1 whole room
  assert.deepEqual(rows[0].room_type_ids, [roomTypeId]);
});

test("only admins can feature a listing", async () => {
  await rejects(
    as(landlordA, "update public.properties set is_featured = true where id = $1", [propertyId]),
    /moderation fields/,
  );
  const { rows } = await as(
    admin,
    "update public.properties set is_featured = true where id = $1 returning is_featured",
    [propertyId],
  );
  assert.equal(rows[0].is_featured, true);
});

test("editing content of a published listing sends it back to review and unfeatures it; slug stays", async () => {
  const { rows } = await as(
    landlordA,
    "update public.properties set name = 'Casa Mia Renamed' where id = $1 returning status, is_featured, slug",
    [propertyId],
  );
  assert.deepEqual(rows[0], { status: "pending", is_featured: false, slug: "casa-mia-dahican" });
});

test("editing contact details of a published listing stays live", async () => {
  await as(admin, "update public.properties set status = 'published' where id = $1", [propertyId]);
  const { rows } = await as(
    landlordA,
    "update public.properties set contact_phone = '09181234567' where id = $1 returning status",
    [propertyId],
  );
  assert.equal(rows[0].status, "published");
});

test("published listings cannot be hard-deleted", async () => {
  const r = await as(landlordA, "delete from public.properties where id = $1", [propertyId]);
  assert.equal(r.affectedRows, 0);
});

// ---------------------------------------------------------------------------
// Occupants & payments
// ---------------------------------------------------------------------------
let occupantId;

test("occupants fill a per-bed room; it becomes occupied when full; over-capacity is blocked", async () => {
  const first = await as(
    landlordA,
    "insert into public.occupants (room_id, full_name, move_in_date) values ($1, 'Test Occupant One', current_date) returning id",
    [bedRoomId],
  );
  occupantId = first.rows[0].id;
  let status = (await sys("select status from public.rooms where id = $1", [bedRoomId])).rows[0].status;
  assert.equal(status, "available");

  await as(
    landlordA,
    "insert into public.occupants (room_id, full_name, move_in_date) values ($1, 'Test Occupant Two', current_date)",
    [bedRoomId],
  );
  status = (await sys("select status from public.rooms where id = $1", [bedRoomId])).rows[0].status;
  assert.equal(status, "occupied");

  await rejects(
    as(
      landlordA,
      "insert into public.occupants (room_id, full_name, move_in_date) values ($1, 'Test Occupant Three', current_date)",
      [bedRoomId],
    ),
    /is full/,
  );

  const view = await as(null, "select available_slots from public.public_property_listings");
  assert.equal(view.rows[0].available_slots, 1);
});

test("moving out frees the room again", async () => {
  await as(landlordA, "update public.occupants set move_out_date = current_date where id = $1", [occupantId]);
  const status = (await sys("select status from public.rooms where id = $1", [bedRoomId])).rows[0].status;
  assert.equal(status, "available");
});

test("a manual 'unavailable' status is never overwritten by occupant changes", async () => {
  await as(landlordA, "update public.rooms set status = 'unavailable' where id = $1", [wholeRoomId]);
  await rejects(
    as(
      landlordA,
      "insert into public.occupants (room_id, full_name, move_in_date) values ($1, 'Test Occupant', current_date)",
      [wholeRoomId],
    ),
    /marked unavailable/,
  );
  await as(landlordA, "update public.rooms set status = 'available' where id = $1", [wholeRoomId]);
});

test("occupants and payments are private", async () => {
  await rejects(as(null, "select * from public.occupants"), /permission denied/);
  await rejects(as(null, "select * from public.payment_records"), /permission denied/);
  const b = await as(landlordB, "select * from public.occupants");
  assert.equal(b.rows.length, 0);
});

test("a 'paid' payment needs a payment date", async () => {
  await rejects(
    as(
      landlordA,
      `insert into public.payment_records (occupant_id, amount, period_start, period_end, status)
       values ($1, 1500, '2026-12-01', '2026-12-31', 'paid')`,
      [occupantId],
    ),
    /paid_needs_date/,
  );
  const ok = await as(
    landlordA,
    `insert into public.payment_records (occupant_id, amount, period_start, period_end, status, payment_date)
     values ($1, 1500, '2026-12-01', '2026-12-31', 'paid', '2026-12-02')`,
    [occupantId],
  );
  assert.equal(ok.affectedRows, 1);
});

test("rooms with history cannot be hard-deleted", async () => {
  await rejects(as(landlordA, "delete from public.rooms where id = $1", [bedRoomId]), /foreign key/);
});

// ---------------------------------------------------------------------------
// Inquiries
// ---------------------------------------------------------------------------
const sendInquiry = (userId, property, email, room = null) =>
  as(
    userId,
    `insert into public.inquiries (property_id, room_id, full_name, email, message)
     values ($1, $2, 'Test Visitor', $3, 'Is a bed still available for next month?')`,
    [property, room, email],
  );

test("visitors can send an inquiry to a published listing", async () => {
  const r = await sendInquiry(null, propertyId, "visitor@example.com", bedRoomId);
  assert.equal(r.affectedRows, 1);
});

test("visitors cannot inquire about a draft listing", async () => {
  const draftId = (await sys("select id from public.properties where landlord_id = $1", [landlordB])).rows[0].id;
  await rejects(sendInquiry(null, draftId, "visitor@example.com"), /row-level security/);
});

test("inquiry room must belong to the property", async () => {
  const draftId = (await sys("select id from public.properties where landlord_id = $1", [landlordB])).rows[0].id;
  await rejects(sendInquiry(null, propertyId, "other@example.com", draftId), /does not belong/);
});

test("visitors cannot set inquiry status or read inquiries", async () => {
  await rejects(
    as(
      null,
      `insert into public.inquiries (property_id, full_name, email, message, status)
       values ($1, 'Test Visitor', 'x@example.com', 'Trying to set status directly.', 'resolved')`,
      [propertyId],
    ),
    /permission denied/,
  );
  await rejects(as(null, "select * from public.inquiries"), /permission denied/);
});

test("rate limit: max 3 inquiries per contact per listing per hour", async () => {
  await sendInquiry(null, propertyId, "spam@example.com");
  await sendInquiry(null, propertyId, "spam@example.com");
  await sendInquiry(null, propertyId, "spam@example.com");
  await rejects(sendInquiry(null, propertyId, "spam@example.com"), /Too many inquiries/);
});

test("only the owner sees inquiries; they may change status but not content", async () => {
  const a = await as(landlordA, "select id from public.inquiries");
  assert.equal(a.rows.length, 4);
  const b = await as(landlordB, "select id from public.inquiries");
  assert.equal(b.rows.length, 0);

  await rejects(as(landlordA, "update public.inquiries set message = 'edited'"), /permission denied/);
  const r = await as(landlordA, "update public.inquiries set status = 'responded'");
  assert.equal(r.affectedRows, 4);
});

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------
test("visitors report a listing; only admins read and resolve reports", async () => {
  await as(
    null,
    `insert into public.reports (property_id, reason, description)
     values ($1, 'misleading_info', 'The photos do not match the actual rooms.')`,
    [propertyId],
  );
  await rejects(as(null, "select * from public.reports"), /permission denied/);
  const a = await as(landlordA, "select * from public.reports");
  assert.equal(a.rows.length, 0);

  const { rows } = await as(
    admin,
    "update public.reports set status = 'resolved', resolution_note = 'Checked with landlord.' returning resolved_by, resolved_at",
  );
  assert.equal(rows[0].resolved_by, admin);
  assert.ok(rows[0].resolved_at);
});

// ---------------------------------------------------------------------------
// Announcements
// ---------------------------------------------------------------------------
test("landlords only see published announcements; only admins write them", async () => {
  await rejects(
    as(landlordA, "insert into public.announcements (title, body, created_by) values ('Hi', 'Body', $1)", [landlordA]),
    /row-level security/,
  );
  await as(admin, "insert into public.announcements (title, body, created_by) values ('Draft notice', 'Not yet', $1)", [admin]);
  await as(admin, "insert into public.announcements (title, body, is_published, created_by) values ('Welcome', 'Hello landlords', true, $1)", [admin]);

  const { rows } = await as(landlordA, "select title from public.announcements");
  assert.deepEqual(rows.map((r) => r.title), ["Welcome"]);
  await rejects(as(null, "select * from public.announcements"), /permission denied/);
});

// ---------------------------------------------------------------------------
// Storage
// ---------------------------------------------------------------------------
test("landlords upload only into their own property folder", async () => {
  const ok = await as(
    landlordA,
    "insert into storage.objects (bucket_id, name) values ('property-photos', $1)",
    [`${landlordA}/${propertyId}/photo.jpg`],
  );
  assert.equal(ok.affectedRows, 1);

  await rejects(
    as(
      landlordB,
      "insert into storage.objects (bucket_id, name) values ('property-photos', $1)",
      [`${landlordA}/${propertyId}/evil.jpg`],
    ),
    /row-level security/,
  );
  await rejects(
    as(
      landlordB,
      "insert into storage.objects (bucket_id, name) values ('property-photos', $1)",
      [`${landlordB}/${propertyId}/evil.jpg`],
    ),
    /row-level security/,
  );
});

test("landlords can list and delete their own files but not see other folders", async () => {
  const own = await as(landlordA, "select name from storage.objects");
  assert.equal(own.rows.length, 1);
  const other = await as(landlordB, "select name from storage.objects");
  assert.equal(other.rows.length, 0);
  const visitor = await as(null, "select name from storage.objects");
  assert.equal(visitor.rows.length, 0);
  const all = await as(admin, "select name from storage.objects");
  assert.equal(all.rows.length, 1);
});

test("photo rows must point into the landlord's own folder; max one cover", async () => {
  await as(
    landlordA,
    "insert into public.property_photos (property_id, storage_path, is_cover) values ($1, $2, true)",
    [propertyId, `${landlordA}/${propertyId}/photo.jpg`],
  );
  await rejects(
    as(
      landlordA,
      "insert into public.property_photos (property_id, storage_path, is_cover) values ($1, $2, true)",
      [propertyId, `${landlordA}/${propertyId}/photo2.jpg`],
    ),
    /one_cover/,
  );
  await rejects(
    as(
      landlordA,
      "insert into public.property_photos (property_id, storage_path) values ($1, $2)",
      [propertyId, `${landlordB}/${propertyId}/photo3.jpg`],
    ),
    /row-level security/,
  );
});

test("adding a photo to a published listing sends it back to review", async () => {
  const status = (await sys("select status from public.properties where id = $1", [propertyId])).rows[0].status;
  assert.equal(status, "pending");
  await as(admin, "update public.properties set status = 'published' where id = $1", [propertyId]);
});

// ---------------------------------------------------------------------------
// Sample listings (migration 7)
// ---------------------------------------------------------------------------
test("the owner (SQL) can insert a published sample listing for a landlord", async () => {
  const { rows } = await sys(
    `insert into public.properties
       (landlord_id, barangay_id, name, description, street_address, status, published_at, is_sample)
     values ($1, $2, 'Sample House', 'A fictional listing used to demonstrate the platform.', 'Purok 1', 'published', now(), true)
     returning id, landlord_id, status, is_sample`,
    [landlordB, barangayId],
  );
  assert.deepEqual(
    { owner: rows[0].landlord_id, status: rows[0].status, sample: rows[0].is_sample },
    { owner: landlordB, status: "published", sample: true },
  );
  // Adding a photo through SQL keeps it published.
  await sys("insert into public.property_photos (property_id, storage_path) values ($1, 'sample/test.svg')", [rows[0].id]);
  const after = await sys("select status from public.properties where id = $1", [rows[0].id]);
  assert.equal(after.rows[0].status, "published");

  const view = await as(null, "select is_sample from public.public_property_listings where id = $1", [rows[0].id]);
  assert.equal(view.rows[0].is_sample, true);

  // Landlords can't unmark it, or mark their own listing as a sample.
  await rejects(
    as(landlordB, "update public.properties set is_sample = false where id = $1", [rows[0].id]),
    /sample flag/,
  );
  const own = await as(
    landlordB,
    `insert into public.properties (landlord_id, barangay_id, name, description, street_address, is_sample)
     values ($1, $2, 'Sneaky', 'Trying to mark my own listing as a sample.', 'Purok 2', true) returning id, is_sample`,
    [landlordB, barangayId],
  );
  assert.equal(own.rows[0].is_sample, false);

  await sys("delete from public.property_photos where property_id = $1", [rows[0].id]);
  await sys("delete from public.properties where id in ($1, $2)", [rows[0].id, own.rows[0].id]);
});

// ---------------------------------------------------------------------------
// Suspension
// ---------------------------------------------------------------------------
test("landlords cannot suspend others; admins can suspend landlords but not admins", async () => {
  const r = await as(landlordA, "update public.profiles set status = 'suspended' where id = $1", [landlordB]);
  assert.equal(r.affectedRows, 0); // RLS hides other profiles
  await rejects(
    as(admin, "update public.profiles set status = 'suspended' where id = $1", [admin]),
    /their own account status/,
  );
});

test("suspending a landlord hides their listings and locks their dashboard data", async () => {
  await as(admin, "update public.profiles set status = 'suspended' where id = $1", [landlordA]);

  const pub = await as(null, "select id from public.public_property_listings");
  assert.equal(pub.rows.length, 0);
  const own = await as(landlordA, "select id from public.properties");
  assert.equal(own.rows.length, 0);
  const profile = await as(landlordA, "select status from public.profiles");
  assert.equal(profile.rows[0].status, "suspended"); // can still see why

  await as(admin, "update public.profiles set status = 'active' where id = $1", [landlordA]);
  const back = await as(null, "select id from public.public_property_listings");
  assert.equal(back.rows.length, 1);
});
