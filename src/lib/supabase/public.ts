import "server-only";

import { createClient } from "@supabase/supabase-js";

import { env } from "@/lib/env";
import type { Database } from "@/types/database";

/**
 * Cookie-less Supabase client for PUBLIC data (published listings, lookups).
 *
 * It always acts as an anonymous visitor, so it can only read what RLS allows
 * the public to read. Because it never touches cookies, it can be used inside
 * `"use cache"` functions to cache public pages safely — no user's private
 * data can end up in a shared cache.
 */
export function createPublicClient() {
  return createClient<Database>(env.supabaseUrl, env.supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
