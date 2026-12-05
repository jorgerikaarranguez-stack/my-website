import { formatPeso } from "@/lib/format";
import type { PaymentRow } from "@/server/queries/landlord";

const monthLabel = (key: string) =>
  new Intl.DateTimeFormat("en-PH", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${key}-01T00:00:00Z`));

/**
 * Income for the last six months (by the month the rent is for): what was paid
 * and what is still pending or overdue. A simple bar per month, numbers beside it.
 */
export function IncomeSummary({ payments }: { payments: PaymentRow[] }) {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (5 - i), 1),
    );
    return d.toISOString().slice(0, 7);
  });
  const rows = months.map((key) => {
    const inMonth = payments.filter((p) => p.period_start.slice(0, 7) === key);
    const paid = inMonth
      .filter((p) => p.status === "paid")
      .reduce((s, p) => s + Number(p.amount), 0);
    const unpaid = inMonth
      .filter((p) => p.status !== "paid")
      .reduce((s, p) => s + Number(p.amount), 0);
    return { key, paid, unpaid };
  });
  const max = Math.max(1, ...rows.map((r) => r.paid + r.unpaid));
  const total = rows.reduce((s, r) => s + r.paid, 0);

  return (
    <section aria-labelledby="income-title" className="surface mb-6 px-5 py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="income-title" className="text-lg font-semibold">
          Income, last 6 months
        </h2>
        <p className="text-sm text-muted-foreground">
          Collected:{" "}
          <span className="font-semibold text-foreground tabular-nums">
            {formatPeso(total)}
          </span>
        </p>
      </div>
      <ul className="mt-4 space-y-3">
        {rows.map((r) => (
          <li
            key={r.key}
            className="grid grid-cols-[4.5rem_1fr] items-center gap-3 sm:grid-cols-[5rem_1fr_15rem]"
          >
            <span className="text-sm font-medium">{monthLabel(r.key)}</span>
            <div
              className="flex h-3 overflow-hidden rounded-full bg-muted"
              aria-hidden
            >
              <div
                className="bg-success"
                style={{ width: `${(r.paid / max) * 100}%` }}
              />
              <div
                className="bg-warning/70"
                style={{ width: `${(r.unpaid / max) * 100}%` }}
              />
            </div>
            <p className="col-span-2 text-sm text-muted-foreground tabular-nums sm:col-span-1 sm:text-right">
              <span className="font-semibold text-foreground">
                {formatPeso(r.paid)}
              </span>{" "}
              paid
              {r.unpaid > 0 && <>, {formatPeso(r.unpaid)} not yet</>}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex flex-wrap gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-full bg-success" aria-hidden /> Paid
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-full bg-warning/70" aria-hidden />{" "}
          Pending or overdue
        </span>
      </p>
    </section>
  );
}
