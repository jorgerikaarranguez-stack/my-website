import "server-only";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/**
 * Read queries for the landlord dashboard. They run as the logged-in landlord,
 * so RLS applies — but RLS also lets every user read PUBLISHED listings of
 * other landlords (they're public). That's why every query here filters by
 * `landlord_id = me` explicitly. These are per-user and never cached.
 */
async function ctx() {
  const user = await requireRole("landlord");
  return { user, supabase: await createClient() };
}

function check<T>(result: { data: T; error: { message: string } | null }, what: string): T {
  if (result.error) throw new Error(`Failed to load ${what}: ${result.error.message}`);
  return result.data;
}

/** Like check(), for list queries: "no rows" becomes an empty array. */
function list<T>(result: { data: T[] | null; error: { message: string } | null }, what: string): T[] {
  return check(result, what) ?? [];
}

export async function getMyProperties({ archived = false } = {}) {
  const { user, supabase } = await ctx();
  let query = supabase
    .from("properties")
    .select(
      `id, name, slug, status, moderation_note, is_featured, is_sample, published_at, archived_at, updated_at,
       barangays ( name ),
       rooms ( id, status, archived_at ),
       property_photos ( storage_path, is_cover, sort_order )`,
    )
    .eq("landlord_id", user.id)
    .order("updated_at", { ascending: false });
  query = archived ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  const data = list(await query, "properties");

  return data.map((p) => {
    const rooms = p.rooms.filter((r) => !r.archived_at);
    const cover = [...p.property_photos].sort(
      (a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order,
    )[0];
    return {
      ...p,
      barangayName: p.barangays?.name ?? "",
      roomCount: rooms.length,
      availableRooms: rooms.filter((r) => r.status === "available").length,
      coverPath: cover?.storage_path ?? null,
    };
  });
}

export type MyPropertyRow = Awaited<ReturnType<typeof getMyProperties>>[number];

export async function getMyProperty(id: string) {
  const { user, supabase } = await ctx();
  const data = check(
    await supabase
      .from("properties")
      .select(
        `*, barangays ( name ),
         property_photos ( id, storage_path, is_cover, sort_order, created_at ),
         property_amenities ( amenity_id )`,
      )
      .eq("id", id)
      .eq("landlord_id", user.id)
      .maybeSingle(),
    "property",
  );
  if (!data) return null;
  return {
    ...data,
    // Gallery order as the landlord arranged it (the public page shows the cover first, then this order).
    photos: [...data.property_photos].sort(
      (a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at),
    ),
    amenityIds: data.property_amenities.map((a) => a.amenity_id),
  };
}

export type MyProperty = NonNullable<Awaited<ReturnType<typeof getMyProperty>>>;

/** Rooms of one property, with how many people currently live in each. */
export async function getRoomsForProperty(propertyId: string) {
  const { user, supabase } = await ctx();
  const data = list(
    await supabase
      .from("rooms")
      .select(
        `id, name, description, pricing_type, monthly_price, capacity, status, archived_at, room_type_id,
         room_types ( label ),
         properties!inner ( landlord_id ),
         occupants ( id, move_out_date )`,
      )
      .eq("property_id", propertyId)
      .eq("properties.landlord_id", user.id)
      .order("archived_at", { ascending: true, nullsFirst: true })
      .order("name"),
    "rooms",
  );
  return data.map(({ occupants, ...room }) => ({
    ...room,
    activeOccupants: occupants.filter((o) => !o.move_out_date).length,
    hasHistory: occupants.length > 0,
  }));
}

export type RoomRow = Awaited<ReturnType<typeof getRoomsForProperty>>[number];

/** Active rooms across all my properties, for "choose a room" fields. */
export async function getMyRoomOptions() {
  const { user, supabase } = await ctx();
  const data = list(
    await supabase
      .from("rooms")
      .select("id, name, capacity, status, properties!inner ( name, landlord_id, archived_at )")
      .eq("properties.landlord_id", user.id)
      .is("properties.archived_at", null)
      .is("archived_at", null)
      .order("name"),
    "rooms",
  );
  return data
    .map((r) => ({ id: r.id, label: `${r.properties.name} — ${r.name}`, status: r.status }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

export async function getMyOccupants({ showPast = false } = {}) {
  const { user, supabase } = await ctx();
  let query = supabase
    .from("occupants")
    .select(
      `id, full_name, contact_phone, notes, move_in_date, move_out_date, room_id,
       rooms!inner ( name, properties!inner ( id, name, landlord_id ) )`,
    )
    .eq("rooms.properties.landlord_id", user.id)
    .order("move_in_date", { ascending: false });
  if (!showPast) query = query.is("move_out_date", null);
  const data = list(await query, "occupants");
  return data.map((o) => ({
    ...o,
    roomName: o.rooms.name,
    propertyName: o.rooms.properties.name,
  }));
}

export type OccupantRow = Awaited<ReturnType<typeof getMyOccupants>>[number];

export async function getMyPayments({ status }: { status?: string } = {}) {
  const { user, supabase } = await ctx();
  let query = supabase
    .from("payment_records")
    .select(
      `id, amount, period_start, period_end, status, payment_date, notes, occupant_id, created_at,
       occupants!inner ( full_name, rooms!inner ( name, properties!inner ( name, landlord_id ) ) )`,
    )
    .eq("occupants.rooms.properties.landlord_id", user.id)
    .order("period_start", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(200);
  if (status) query = query.eq("status", status);
  const data = list(await query, "payments");
  return data.map((p) => ({
    ...p,
    occupantName: p.occupants.full_name,
    roomName: p.occupants.rooms.name,
    propertyName: p.occupants.rooms.properties.name,
  }));
}

export type PaymentRow = Awaited<ReturnType<typeof getMyPayments>>[number];

/** Current and past occupants, for the "who paid" field. */
export async function getOccupantOptions() {
  const occupants = await getMyOccupants({ showPast: true });
  return occupants.map((o) => ({
    id: o.id,
    label: `${o.full_name} — ${o.propertyName}, ${o.roomName}${o.move_out_date ? " (moved out)" : ""}`,
  }));
}

export async function getMyInquiries({ status }: { status?: string } = {}) {
  const { user, supabase } = await ctx();
  let query = supabase
    .from("inquiries")
    .select(
      `id, full_name, email, phone, message, status, created_at,
       properties!inner ( name, slug, landlord_id ),
       rooms ( name )`,
    )
    .eq("properties.landlord_id", user.id)
    .order("created_at", { ascending: false })
    .limit(200);
  if (status) query = query.eq("status", status);
  return list(await query, "inquiries");
}

export type InquiryRow = Awaited<ReturnType<typeof getMyInquiries>>[number];

/** Numbers and recent activity for the overview page. */
export async function getLandlordOverview() {
  const { user, supabase } = await ctx();

  const [properties, rooms, newInquiries, recentInquiries, recentPayments, announcements] = await Promise.all([
    supabase.from("properties").select("id, status").eq("landlord_id", user.id).is("archived_at", null),
    supabase
      .from("rooms")
      .select("status, properties!inner ( landlord_id, archived_at )")
      .eq("properties.landlord_id", user.id)
      .is("properties.archived_at", null)
      .is("archived_at", null),
    supabase
      .from("inquiries")
      .select("id, properties!inner ( landlord_id )", { count: "exact", head: true })
      .eq("properties.landlord_id", user.id)
      .eq("status", "new"),
    supabase
      .from("inquiries")
      .select("id, full_name, created_at, status, properties!inner ( name, landlord_id )")
      .eq("properties.landlord_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("payment_records")
      .select(
        "id, amount, status, created_at, occupants!inner ( full_name, rooms!inner ( properties!inner ( landlord_id ) ) )",
      )
      .eq("occupants.rooms.properties.landlord_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("announcements")
      .select("id, title, body, published_at")
      .eq("is_published", true)
      .order("published_at", { ascending: false })
      .limit(3),
  ]);

  const props = list(properties, "properties");
  const roomList = list(rooms, "rooms");
  check(newInquiries, "inquiries");

  const activity = [
    ...list(recentInquiries, "inquiries").map((i) => ({
      id: `inq-${i.id}`,
      at: i.created_at,
      text: `${i.full_name} sent an inquiry about ${i.properties.name}`,
      href: "/dashboard/inquiries",
    })),
    ...list(recentPayments, "payments").map((p) => ({
      id: `pay-${p.id}`,
      at: p.created_at,
      text: `Payment of ₱${Number(p.amount).toLocaleString("en-PH")} recorded for ${p.occupants.full_name} (${p.status})`,
      href: "/dashboard/payments",
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 6);

  return {
    user,
    stats: {
      properties: props.length,
      published: props.filter((p) => p.status === "published").length,
      pending: props.filter((p) => p.status === "pending").length,
      rooms: roomList.length,
      available: roomList.filter((r) => r.status === "available").length,
      occupied: roomList.filter((r) => r.status === "occupied").length,
      newInquiries: newInquiries.count ?? 0,
    },
    activity,
    announcements: list(announcements, "announcements"),
  };
}
