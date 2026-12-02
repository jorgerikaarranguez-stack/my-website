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
