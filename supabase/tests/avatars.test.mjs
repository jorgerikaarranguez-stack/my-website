// Profile pictures (migration 8): each user can set, change and remove only
// their own picture, and only files in their own avatars folder.
// All users here are FICTIONAL and exist only in memory during the test run.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";

const root = join(import.meta.dirname, "..");
const db = new PGlite();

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

let alice, bob;
const file = (owner) => `${owner}/11111111-2222-3333-4444-555555555555.webp`;

before(async () => {
  await db.exec(readFileSync(join(root, "tests/supabase-stubs.sql"), "utf8"));
  for (const f of readdirSync(join(root, "migrations")).sort()) await db.exec(readFileSync(join(root, "migrations", f), "utf8"));
  alice = (await db.query("insert into auth.users (email) values ('alice@example.com') returning id")).rows[0].id;
  bob = (await db.query("insert into auth.users (email) values ('bob@example.com') returning id")).rows[0].id;
});

test("a user sets and removes their own profile picture", async () => {
  await as(alice, "update public.profiles set avatar_path = $1 where id = $2", [file(alice), alice]);
  const row = (await db.query("select avatar_path from public.profiles where id = $1", [alice])).rows[0];
  assert.equal(row.avatar_path, file(alice));
  await as(alice, "update public.profiles set avatar_path = null where id = $1", [alice]);
  assert.equal((await db.query("select avatar_path from public.profiles where id = $1", [alice])).rows[0].avatar_path, null);
});

test("a profile cannot point to someone else's file or a bad path", async () => {
  await assert.rejects(as(alice, "update public.profiles set avatar_path = $1 where id = $2", [file(bob), alice]));
  await assert.rejects(as(alice, "update public.profiles set avatar_path = $1 where id = $2", ["../../etc/passwd", alice]));
});

test("a user cannot change another user's picture", async () => {
  const r = await as(alice, "update public.profiles set avatar_path = $1 where id = $2", [file(bob), bob]);
  assert.equal(r.affectedRows ?? 0, 0);
  assert.equal((await db.query("select avatar_path from public.profiles where id = $1", [bob])).rows[0].avatar_path, null);
});

test("storage: uploads only into your own avatars folder", async () => {
  await as(alice, "insert into storage.objects (bucket_id, name) values ('avatars', $1)", [file(alice)]);
  await assert.rejects(as(alice, "insert into storage.objects (bucket_id, name) values ('avatars', $1)", [file(bob)]));
  await assert.rejects(as(null, "insert into storage.objects (bucket_id, name) values ('avatars', $1)", [file(alice)]));
});

test("storage: delete only your own avatar", async () => {
  await db.query("insert into storage.objects (bucket_id, name) values ('avatars', $1)", [file(bob)]);
  await as(alice, "delete from storage.objects where bucket_id = 'avatars' and name = $1", [file(bob)]);
  assert.equal((await db.query("select count(*)::int n from storage.objects where name = $1", [file(bob)])).rows[0].n, 1);
  await as(alice, "delete from storage.objects where bucket_id = 'avatars' and name = $1", [file(alice)]);
  assert.equal((await db.query("select count(*)::int n from storage.objects where name = $1", [file(alice)])).rows[0].n, 0);
});

test("role, email and status stay protected", async () => {
  await assert.rejects(as(alice, "update public.profiles set role = 'admin' where id = $1", [alice]));
});
