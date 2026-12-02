// Verifies supabase/samples.sql runs cleanly (twice) and produces the expected
// public listings. Run with:  npm run test:db

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";

const root = join(import.meta.dirname, "..");
const db = new PGlite();

before(async () => {
  await db.exec(readFileSync(join(root, "tests/supabase-stubs.sql"), "utf8"));
  for (const file of readdirSync(join(root, "migrations")).sort()) {
    await db.exec(readFileSync(join(root, "migrations", file), "utf8"));
  }
  await db.exec(readFileSync(join(root, "seed.sql"), "utf8"));
});

test("samples.sql refuses to run without the demo landlord", async () => {
  await assert.rejects(db.exec(readFileSync(join(root, "samples.sql"), "utf8")), /demo landlord/);
});

test("samples.sql creates three public sample listings and is re-runnable", async () => {
  await db.query("insert into auth.users (email) values ('demo.landlord@example.com')");
  const sql = readFileSync(join(root, "samples.sql"), "utf8");
  await db.exec(sql);
  await db.exec(sql); // second run must replace, not duplicate

  await db.exec("set role anon");
  const { rows } = await db.query(
    "select name, is_sample, is_featured, starting_price, starting_pricing_type, available_slots, cover_photo_path from public.public_property_listings order by published_at",
  );
  await db.exec("reset role");

  assert.equal(rows.length, 3);
  assert.ok(rows.every((r) => r.is_sample));
  const byName = Object.fromEntries(rows.map((r) => [r.name, r]));
  assert.equal(byName["Casa Dahican Boarding House"].is_featured, true);
  assert.equal(Number(byName["Casa Dahican Boarding House"].starting_price), 1800);
  assert.equal(byName["Casa Dahican Boarding House"].available_slots, 2 + 4 + 1); // 2 occupants in Room A
  assert.equal(byName["Poblacion Garden Rooms"].available_slots, 2); // Garden Room 1 occupied
  assert.equal(byName["Matiao Student Residences"].cover_photo_path, "sample/matiao-residences-front.svg");

  const owner = await db.query("select full_name, role from public.profiles where email = 'demo.landlord@example.com'");
  assert.deepEqual(owner.rows[0], { full_name: "Abodee Demo Landlord", role: "landlord" });
});
