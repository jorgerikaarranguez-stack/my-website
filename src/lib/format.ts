import { siteConfig } from "@/lib/constants";

const pesoFormatter = new Intl.NumberFormat(siteConfig.locale, {
  style: "currency",
  currency: siteConfig.currency,
  maximumFractionDigits: 0,
});

/** Formats a number as Philippine pesos, e.g. 3500 → "₱3,500". */
export function formatPeso(amount: number): string {
  return pesoFormatter.format(amount);
}

/** "per_bed" → "/ head", "per_room" → "/ room". */
export function pricingSuffix(pricingType: string | null | undefined): string {
  return pricingType === "per_bed" ? "/ head" : "/ room";
}

/** "3 slots open" / "1 slot open" / "Fully occupied". */
export function slotsLabel(slots: number | null | undefined): string {
  if (!slots) return "Fully occupied";
  return `${slots} ${slots === 1 ? "slot" : "slots"} open`;
}

const dateFormatter = new Intl.DateTimeFormat(siteConfig.locale, { month: "short", day: "numeric", year: "numeric" });

export function formatDate(value: string | Date): string {
  return dateFormatter.format(new Date(value));
}

const roomNameCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

/** Sorts room names the way people count: Room 1, Room 2 … Room 10, Room 11 (not Room 1, Room 11, Room 2). */
export function compareRoomNames(a: string, b: string): number {
  return roomNameCollator.compare(a, b);
}

/** Usual monthly rent for one person: bed price, or an even share of a whole-room rent. */
export function suggestedRent(monthlyPrice: number, pricingType: string, peopleInRoom: number): number {
  const price = Number(monthlyPrice);
  return pricingType === "per_bed" ? price : Math.round(price / Math.max(1, peopleInRoom));
}
