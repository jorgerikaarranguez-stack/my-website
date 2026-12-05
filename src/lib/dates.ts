/** Today's date in the Philippines as YYYY-MM-DD (the format date inputs and the database use). */
export function today(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
}

/** First and last day of the current month, as YYYY-MM-DD. */
export function currentMonthRange(): { start: string; end: string } {
  const [y, m] = today().split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const mm = String(m).padStart(2, "0");
  return { start: `${y}-${mm}-01`, end: `${y}-${mm}-${String(last).padStart(2, "0")}` };
}

/** The day of the month rent is due: the chosen day, else the move-in day (at most 28, so it exists every month). */
export function rentDueDay(chosen: number | null | undefined, moveInDate: string): number {
  return chosen ?? Math.min(28, Number(moveInDate.slice(8, 10)) || 1);
}

/** "Due in 3 days", "Due today", "Overdue by 2 days" for this month's due day. */
export function dueLabel(dueDay: number): { text: string; overdue: boolean } {
  const day = Number(today().slice(8, 10));
  const diff = dueDay - day;
  if (diff > 0) return { text: `Due in ${diff} ${diff === 1 ? "day" : "days"} (the ${ordinal(dueDay)})`, overdue: false };
  if (diff === 0) return { text: "Due today", overdue: false };
  return { text: `Overdue by ${-diff} ${diff === -1 ? "day" : "days"} (due the ${ordinal(dueDay)})`, overdue: true };
}

export function ordinal(n: number): string {
  const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n}${s}`;
}
