// Verifies supabase/maintenance/remove-test-data.sql removes only test data.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";

const root = join(import.meta.dirname, "..");

test("remove-test-data.sql deletes test accounts' data and keeps samples", async () => {
  const db = new PGlite();
  await db.exec(readFileSync(join(root, "tests/supabase-stubs.sql"), "utf8"));
  for (const f of readdirSync(join(root, "migrations")).sort()) await db.exec(readFileSync(join(root, "migrations", f), "utf8"));
  await db.exec(readFileSync(join(root, "seed.sql"), "utf8"));
  await db.query("insert into auth.users (email) values ('demo.landlord@example.com')");
  await db.exec(readFileSync(join(root, "samples.sql"), "utf8"));

  // A test landlord with full history, like the automated tests left behind.
  const tester = (await db.query("insert into auth.users (email) values ('abodee.test.landlord.e@example.com') returning id")).rows[0].id;
  const p = (await db.query(
    `insert into public.properties (landlord_id, barangay_id, name, description, street_address, status, published_at)
     values ($1, 1, 'ZZ Test House', 'Fictional property for the cleanup test.', 'Test', 'published', now()) returning id`, [tester])).rows[0].id;
  const room = (await db.query(
    "insert into public.rooms (property_id, room_type_id, name, pricing_type, monthly_price, capacity) values ($1, 1, 'R1', 'per_bed', 1500, 2) returning id", [p])).rows[0].id;
  const occ = (await db.query("insert into public.occupants (room_id, full_name, move_in_date) values ($1, 'ZZ Occupant', current_date) returning id", [room])).rows[0].id;
  await db.query("insert into public.payment_records (occupant_id, amount, period_start, period_end) values ($1, 1500, '2026-12-01', '2026-12-31')", [occ]);
  await db.query("insert into public.inquiries (property_id, full_name, email, message) values ($1, 'Someone', 'a@example.com', 'Message to the test property.')", [p]);
  await db.query("insert into public.reports (property_id, reason, description) values ($1, 'other', 'Report on the test property.')", [p]);
  const sample = (await db.query("select id from public.properties where is_sample limit 1")).rows[0].id;
  await db.query("insert into public.inquiries (property_id, full_name, email, message) values ($1, 'ZZ Live Test', 'z@example.com', 'Live deployment test.')", [sample]);

  const before = (await db.query("select count(*)::int n from public.inquiries where full_name like 'Sample Visitor%'")).rows[0].n;
  const result = await db.exec(readFileSync(join(root, "maintenance/remove-test-data.sql"), "utf8"));
  const summary = result.at(-1).rows[0];

  assert.equal(summary.test_properties_left, 0);
  assert.equal(Number(summary.sample_listings_kept), 3);
  assert.equal(summary.test_accounts_to_delete, "abodee.test.landlord.e@example.com");
  const after = (await db.query("select count(*)::int n from public.inquiries where full_name like 'Sample Visitor%'")).rows[0].n;
  assert.equal(after, before, "sample inquiries are kept");
  assert.equal((await db.query("select count(*)::int n from public.inquiries where full_name = 'ZZ Live Test'")).rows[0].n, 0);
  assert.equal((await db.query("select count(*)::int n from public.payment_records")).rows[0].n, 2, "only the sample payments remain");
  // The test user can now be deleted (no remaining references).
  await db.query("delete from auth.users where id = $1", [tester]);
});
