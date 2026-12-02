import "server-only";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/**
 * Read queries for the admin dashboard. They run as the logged-in admin; the
 * `is_admin()` RLS policies grant platform-wide read access. Never cached.
 */
async function ctx() {
  const user = await requireRole("admin");
  return { user, supabase: await createClient() };
}

function list<T>(result: { data: T[] | null; error: { message: string } | null }, what: string): T[] {
  if (result.error) throw new Error(`Failed to load ${what}: ${result.error.message}`);
  return result.data ?? [];
}

/** Strips characters with special meaning in PostgREST filters. */
const clean = (q: string) => q.replace(/[%,()*\\:"']/g, " ").replace(/\s+/g, " ").trim();

export async function getAdminOverview() {
  const { supabase } = await ctx();
  const [landlords, properties, openReports, recentProps, recentLandlords, recentReports] = await Promise.all([
    supabase.from("profiles").select("status").eq("role", "landlord"),
    supabase.from("properties").select("status, archived_at"),
    supabase.from("reports").select("id", { count: "exact", head: true }).eq("status", "open"),
    supabase
      .from("properties")
      .select("id, name, status, updated_at, profiles!properties_landlord_id_fkey ( full_name )")
      .order("updated_at", { ascending: false })
      .limit(5),
    supabase.from("profiles").select("id, full_name, created_at").eq("role", "landlord").order("created_at", { ascending: false }).limit(5),
    supabase
      .from("reports")
      .select("id, reason, created_at, properties ( name )")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const lls = list(landlords, "landlords");
  const props = list(properties, "properties").filter((p) => !p.archived_at);
  if (openReports.error) throw new Error(openReports.error.message);

  const activity = [
    ...list(recentProps, "properties").map((p) => ({
      id: `p-${p.id}`,
      at: p.updated_at,
      text: `${p.name} (${p.profiles?.full_name ?? "landlord"}) — now ${p.status}`,
      href: `/admin/properties/${p.id}`,
    })),
    ...list(recentLandlords, "landlords").map((l) => ({
      id: `l-${l.id}`,
      at: l.created_at,
      text: `${l.full_name} registered as a landlord`,
      href: `/admin/landlords/${l.id}`,
    })),
    ...list(recentReports, "reports").map((r) => ({
      id: `r-${r.id}`,
      at: r.created_at,
      text: `Report filed about ${r.properties?.name ?? "a listing"}`,
      href: "/admin/reports",
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 8);

  return {
    stats: {
      landlords: lls.length,
      suspendedLandlords: lls.filter((l) => l.status === "suspended").length,
      properties: props.length,
      published: props.filter((p) => p.status === "published").length,
      pending: props.filter((p) => p.status === "pending").length,
      rejected: props.filter((p) => p.status === "rejected").length,
      suspended: props.filter((p) => p.status === "suspended").length,
      openReports: openReports.count ?? 0,
    },
    activity,
  };
}

const PROPERTY_ROW = `id, name, slug, status, is_featured, is_sample, submitted_at, published_at, archived_at, updated_at,
  barangays ( name ),
  profiles!properties_landlord_id_fkey ( id, full_name, email )` as const;

export async function getAdminProperties(filters: { q?: string; status?: string; archived?: boolean } = {}) {
  const { supabase } = await ctx();
  let query = supabase.from("properties").select(PROPERTY_ROW).order("updated_at", { ascending: false }).limit(200);
  if (filters.status) query = query.eq("status", filters.status);
  query = filters.archived ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  const q = filters.q ? clean(filters.q) : "";
  if (q) query = query.or(`name.ilike.%${q}%,street_address.ilike.%${q}%`);
  return list(await query, "properties");
}

export type AdminPropertyRow = Awaited<ReturnType<typeof getAdminProperties>>[number];

export async function getPendingListings() {
  const { supabase } = await ctx();
  return list(
    await supabase
      .from("properties")
      .select(`${PROPERTY_ROW}, rooms ( id ), property_photos ( storage_path, is_cover )`)
      .eq("status", "pending")
      .is("archived_at", null)
      .order("submitted_at", { ascending: true }),
    "pending listings",
  );
}

export async function getAdminProperty(id: string) {
  const { supabase } = await ctx();
  const { data, error } = await supabase
    .from("properties")
    .select(
      `*, barangays ( name ),
       profiles!properties_landlord_id_fkey ( id, full_name, email, phone, status ),
       rooms ( id, name, description, pricing_type, monthly_price, capacity, status, archived_at, room_types ( label ) ),
       property_photos ( id, storage_path, is_cover, sort_order ),
       property_amenities ( amenities ( id, name, icon ) ),
       reports ( id, reason, description, status, created_at )`,
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Failed to load property: ${error.message}`);
  if (!data) return null;
  return {
    ...data,
    rooms: data.rooms.filter((r) => !r.archived_at).sort((a, b) => a.monthly_price - b.monthly_price),
    photos: [...data.property_photos].sort(
      (a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order,
    ),
    amenities: data.property_amenities.map((pa) => pa.amenities).filter((a): a is NonNullable<typeof a> => !!a),
    reports: [...data.reports].sort((a, b) => b.created_at.localeCompare(a.created_at)),
  };
}

export type AdminProperty = NonNullable<Awaited<ReturnType<typeof getAdminProperty>>>;

export async function getLandlords(filters: { q?: string; status?: string } = {}) {
  const { supabase } = await ctx();
  let query = supabase
    .from("profiles")
    .select("id, full_name, email, phone, status, created_at, properties!properties_landlord_id_fkey ( id, status, archived_at )")
    .eq("role", "landlord")
    .order("created_at", { ascending: false });
  if (filters.status) query = query.eq("status", filters.status);
  const q = filters.q ? clean(filters.q) : "";
  if (q) query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%`);
  return list(await query, "landlords").map((l) => {
    const active = l.properties.filter((p) => !p.archived_at);
    return {
      ...l,
      propertyCount: active.length,
      publishedCount: active.filter((p) => p.status === "published").length,
    };
  });
}

export async function getLandlord(id: string) {
  const { supabase } = await ctx();
  const { data, error } = await supabase
    .from("profiles")
    .select(
      `id, full_name, email, phone, status, role, created_at,
       properties!properties_landlord_id_fkey ( id, name, slug, status, is_featured, archived_at, updated_at, barangays ( name ) )`,
    )
    .eq("id", id)
    .eq("role", "landlord")
    .maybeSingle();
  if (error) throw new Error(`Failed to load landlord: ${error.message}`);
  return data;
}

export async function getReports(status?: string) {
  const { supabase } = await ctx();
  let query = supabase
    .from("reports")
    .select(
      `id, reason, description, reporter_email, status, resolution_note, resolved_at, created_at,
       properties ( id, name, slug, status ),
       profiles!reports_resolved_by_fkey ( full_name )`,
    )
    .order("created_at", { ascending: false })
    .limit(200);
  if (status) query = query.eq("status", status);
  return list(await query, "reports");
}

export async function getAnnouncements() {
  const { supabase } = await ctx();
  return list(
    await supabase
      .from("announcements")
      .select("id, title, body, is_published, published_at, created_at, updated_at")
      .order("created_at", { ascending: false }),
    "announcements",
  );
}
