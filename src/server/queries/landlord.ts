import "server-only";

import { compareRoomNames, suggestedRent } from "@/lib/format";
import { getCurrentUser, requireRole } from "@/lib/auth";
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
      `id, name, slug, status, moderation_note, is_featured, is_sample, published_at, archived_at, updated_at, created_at,
       barangays ( name ),
       rooms ( id, status, archived_at ),
       property_photos ( storage_path, is_cover, sort_order )`,
    )
    .eq("landlord_id", user.id)
    .order("created_at", { ascending: true }); // oldest first → stable "Property 1, 2, …" numbering
  query = archived ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  const data = list(await query, "properties");

  return data.map((p, index) => {
    const rooms = p.rooms.filter((r) => !r.archived_at);
    const cover = [...p.property_photos].sort(
      (a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order,
    )[0];
    return {
      ...p,
      number: index + 1,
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
         property_amenities ( amenity_id ),
         rooms ( id, archived_at )`,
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
    activeRoomCount: data.rooms.filter((r) => !r.archived_at).length,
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
  return data
    .map(({ occupants, ...room }) => ({
      ...room,
      activeOccupants: occupants.filter((o) => !o.move_out_date).length,
      hasHistory: occupants.length > 0,
    }))
    .sort((a, b) => Number(!!a.archived_at) - Number(!!b.archived_at) || compareRoomNames(a.name, b.name));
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
    .sort((a, b) => compareRoomNames(a.label, b.label));
}

export async function getMyOccupants({ showPast = false } = {}) {
  const { user, supabase } = await ctx();
  let query = supabase
    .from("occupants")
    .select(
      `id, full_name, contact_phone, notes, move_in_date, move_out_date, rent_due_day, room_id,
       rooms!inner ( name, monthly_price, pricing_type, properties!inner ( id, name, landlord_id ) )`,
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

export async function getMyPayments({ status, propertyId }: { status?: string; propertyId?: string } = {}) {
  const { user, supabase } = await ctx();
  let query = supabase
    .from("payment_records")
    .select(
      `id, amount, period_start, period_end, status, payment_date, notes, kind, occupant_id, created_at,
       occupants!inner ( full_name, rooms!inner ( id, name, properties!inner ( id, name, landlord_id ) ) )`,
    )
    .eq("occupants.rooms.properties.landlord_id", user.id)
    .order("period_start", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(500);
  if (status) query = query.eq("status", status);
  if (propertyId) query = query.eq("occupants.rooms.properties.id", propertyId);
  const data = list(await query, "payments");
  return data.map((p) => ({
    ...p,
    occupantName: p.occupants.full_name,
    roomId: p.occupants.rooms.id,
    roomName: p.occupants.rooms.name,
    propertyId: p.occupants.rooms.properties.id,
    propertyName: p.occupants.rooms.properties.name,
  }));
}

/** All my properties (archived ones too, since they can still have payment history), for filters. */
export async function getMyPropertyOptions() {
  const { user, supabase } = await ctx();
  const data = list(
    await supabase
      .from("properties")
      .select("id, name, archived_at")
      .eq("landlord_id", user.id)
      .order("created_at", { ascending: true }),
    "properties",
  );
  return data.map((p) => ({ id: p.id, label: p.archived_at ? `${p.name} (archived)` : p.name }));
}

export type PaymentRow = Awaited<ReturnType<typeof getMyPayments>>[number];

/**
 * Current occupants grouped by property, then by room (every active room is
 * listed, including empty ones). Past occupants are not shown here, but they
 * stay in the database so their payment history remains intact.
 */
export async function getOccupancyByProperty() {
  const { user, supabase } = await ctx();
  const data = list(
    await supabase
      .from("properties")
      .select(
        `id, name,
         rooms ( id, name, capacity, pricing_type, monthly_price, status, archived_at,
           occupants ( id, full_name, contact_phone, notes, move_in_date, move_out_date, rent_due_day ) )`,
      )
      .eq("landlord_id", user.id)
      .is("archived_at", null)
      .order("created_at", { ascending: true }),
    "occupancy",
  );

  return data.map((property, index) => {
    const rooms = property.rooms
      .filter((r) => !r.archived_at)
      .sort((a, b) => compareRoomNames(a.name, b.name))
      .map((room) => ({
        ...room,
        current: room.occupants
          .filter((o) => !o.move_out_date)
          .sort((a, b) => a.move_in_date.localeCompare(b.move_in_date)),
      }));
    return {
      id: property.id,
      name: property.name,
      number: index + 1,
      rooms,
      occupantCount: rooms.reduce((n, r) => n + r.current.length, 0),
      capacity: rooms.reduce((n, r) => n + r.capacity, 0),
    };
  });
}

export type OccupancyProperty = Awaited<ReturnType<typeof getOccupancyByProperty>>[number];

/** Current and past occupants, for the "who paid" field. */
/**
 * Occupants for "who is this payment for?" fields. `rent` is the usual monthly
 * amount: the bed price for a per-person room, or the room price split evenly
 * between the people in a whole-room rental. `current` is false once moved out.
 */
export async function getOccupantOptions() {
  const occupants = await getMyOccupants({ showPast: true });
  const livingInRoom = new Map<string, number>();
  for (const o of occupants) if (!o.move_out_date) livingInRoom.set(o.room_id, (livingInRoom.get(o.room_id) ?? 0) + 1);
  return occupants
    .map((o) => ({
      id: o.id,
      label: `${o.full_name}, ${o.propertyName} ${o.roomName}${o.move_out_date ? " (moved out)" : ""}`,
      rent: suggestedRent(o.rooms.monthly_price, o.rooms.pricing_type, livingInRoom.get(o.room_id) ?? 1),
      current: !o.move_out_date,
    }))
    .sort((a, b) => Number(b.current) - Number(a.current) || compareRoomNames(a.label, b.label));
}

export type OccupantOption = Awaited<ReturnType<typeof getOccupantOptions>>[number];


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

/**
 * Overview numbers, kept separate per property (never combined into one
 * figure), plus an account-wide summary row and published announcements.
 */
export async function getLandlordOverview() {
  const { user, supabase } = await ctx();

  const [properties, announcements] = await Promise.all([
    supabase
      .from("properties")
      .select(
        "id, name, status, barangays ( name ), rooms ( status, archived_at ), inquiries ( status ), property_photos ( storage_path, is_cover, sort_order )",
      )
      .eq("landlord_id", user.id)
      .is("archived_at", null)
      .order("created_at", { ascending: true }),
    supabase
      .from("announcements")
      .select("id, title, body, published_at")
      .eq("is_published", true)
      .order("published_at", { ascending: false })
      .limit(3),
  ]);

  const perProperty = list(properties, "properties").map((p, index) => {
    const rooms = p.rooms.filter((r) => !r.archived_at);
    const cover = [...p.property_photos].sort(
      (a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order,
    )[0];
    return {
      id: p.id,
      name: p.name,
      status: p.status,
      number: index + 1,
      barangayName: p.barangays?.name ?? "",
      coverPath: (cover?.storage_path ?? null) as string | null, // a property may have no photos yet
      totalRooms: rooms.length,
      vacantRooms: rooms.filter((r) => r.status === "available").length,
      occupiedRooms: rooms.filter((r) => r.status === "occupied").length,
      unavailableRooms: rooms.filter((r) => r.status === "unavailable").length,
      newInquiries: p.inquiries.filter((i) => i.status === "new").length,
    };
  });

  const sum = (key: "totalRooms" | "vacantRooms" | "occupiedRooms" | "unavailableRooms" | "newInquiries") =>
    perProperty.reduce((n, p) => n + p[key], 0);

  return {
    user,
    properties: perProperty,
    summary: {
      properties: perProperty.length,
      totalRooms: sum("totalRooms"),
      vacantRooms: sum("vacantRooms"),
      occupiedRooms: sum("occupiedRooms"),
      unavailableRooms: sum("unavailableRooms"),
      newInquiries: sum("newInquiries"),
    },
    announcements: list(announcements, "announcements"),
  };
}

export type OverviewProperty = Awaited<ReturnType<typeof getLandlordOverview>>["properties"][number];

/** How many inquiries are still "new" (for the menu badge). Never redirects: 0 when not a landlord. */
export async function getNewInquiryCount(): Promise<number> {
  const user = await getCurrentUser();
  if (!user || user.role !== "landlord") return 0;
  const supabase = await createClient();
  const { count } = await supabase
    .from("inquiries")
    .select("id, properties!inner ( landlord_id )", { count: "exact", head: true })
    .eq("properties.landlord_id", user.id)
    .eq("status", "new");
  return count ?? 0;
}
