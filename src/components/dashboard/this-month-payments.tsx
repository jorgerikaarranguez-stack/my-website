import { BedIcon, CheckIcon, PencilSimpleIcon } from "@phosphor-icons/react/ssr";

import { PaymentDialog } from "@/components/dashboard/payment-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { InitialsAvatar } from "@/components/shared/initials-avatar";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { currentMonthRange, dueLabel, rentDueDay, today } from "@/lib/dates";
import { formatDate, formatPeso, suggestedRent } from "@/lib/format";
import { markPaymentPaidAction, savePaymentAction } from "@/server/actions/records";
import type { OccupancyProperty, OccupantOption, PaymentRow } from "@/server/queries/landlord";

const monthName = (iso: string) =>
  new Intl.DateTimeFormat("en-PH", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

/**
 * "This month" checklist: everyone living in a room right now, with their usual
 * rent and whether this month is paid. One tap records a payment for today;
 * "Other amount" opens the full form already filled in.
 */
export function ThisMonthPayments({
  properties,
  payments,
  occupantOptions,
}: {
  properties: OccupancyProperty[];
  /** Payment records of the current occupants (any period); this month's are picked out here. */
  payments: PaymentRow[];
  occupantOptions: OccupantOption[];
}) {
  const month = currentMonthRange();
  // Only rent counts here; deposits and bills are kept in All records.
  const thisMonth = payments.filter(
    (p) => (p.kind ?? "rent") === "rent" && p.period_start <= month.end && p.period_end >= month.start,
  );
  const recordFor = (occupantId: string) => {
    const mine = thisMonth.filter((p) => p.occupant_id === occupantId);
    return mine.find((p) => p.status === "paid") ?? mine[0];
  };

  const people = properties.flatMap((property) =>
    property.rooms.flatMap((room) =>
      room.current.map((o) => ({ o, rent: suggestedRent(room.monthly_price, room.pricing_type, room.current.length) })),
    ),
  );
  const paidPeople = people.filter(({ o }) => recordFor(o.id)?.status === "paid");
  const expected = people.reduce((sum, p) => sum + p.rent, 0);
  const collected = thisMonth.filter((p) => p.status === "paid").reduce((sum, p) => sum + Number(p.amount), 0);

  if (!people.length) {
    return <p className="surface px-5 py-6 text-muted-foreground">No one lives in these rooms right now, so there is no rent to track this month.</p>;
  }

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-3 sm:max-w-2xl sm:grid-cols-3">
        <div className="rounded-3xl bg-success-muted px-5 py-4">
          <dt className="text-sm font-medium text-foreground/80">Paid this month</dt>
          <dd className="mt-1 text-2xl font-bold text-success tabular-nums">
            {paidPeople.length} of {people.length}
          </dd>
        </div>
        <div className="rounded-3xl bg-card px-5 py-4 shadow-card">
          <dt className="text-sm font-medium text-foreground/80">Collected</dt>
          <dd className="mt-1 text-2xl font-bold tabular-nums">{formatPeso(collected)}</dd>
        </div>
        <div className="col-span-2 rounded-3xl bg-card px-5 py-4 shadow-card sm:col-span-1">
          <dt className="text-sm font-medium text-foreground/80">Expected</dt>
          <dd className="mt-1 text-2xl font-bold tabular-nums">{formatPeso(expected)}</dd>
        </div>
      </dl>

      <p className="text-sm text-muted-foreground">
        {monthName(month.start)}. The amount is each person&apos;s usual rent (a whole-room rent is split between the people in
        the room). Use <span className="font-semibold text-foreground">Other amount</span> for partial payments or a different date.
      </p>

      <div className="space-y-8">
        {properties
          .filter((property) => property.occupantCount > 0)
          .map((property) => (
            <section key={property.id} aria-labelledby={`month-${property.id}`} className="surface">
              <header className="border-b px-5 py-4">
                <h2 id={`month-${property.id}`} className="text-lg font-semibold">
                  {property.name}
                </h2>
              </header>
              <ul className="divide-y">
                {property.rooms
                  .filter((room) => room.current.length > 0)
                  .map((room) => (
                    <li key={room.id} className="px-5 py-4">
                      <h3 className="mb-3 flex items-center gap-3 font-semibold">
                        <span className="flex size-9 items-center justify-center rounded-full bg-olive-muted text-olive-strong">
                          <BedIcon className="size-5" aria-hidden />
                        </span>
                        {room.name}
                      </h3>
                      <ul className="space-y-2">
                        {room.current.map((o) => {
                          const rent = suggestedRent(room.monthly_price, room.pricing_type, room.current.length);
                          const record = recordFor(o.id);
                          const due = record?.status === "paid" ? null : dueLabel(rentDueDay(o.rent_due_day, o.move_in_date));
                          return (
                            <li
                              key={o.id}
                              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/60 p-3"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <InitialsAvatar name={o.full_name} />
                                <div className="min-w-0">
                                  <p className="font-medium">{o.full_name}</p>
                                  <p className="text-sm text-muted-foreground">
                                    {record?.status === "paid"
                                      ? `${formatPeso(Number(record.amount))} paid ${formatDate(record.payment_date ?? record.period_start)}`
                                      : record
                                        ? `${formatPeso(Number(record.amount))} recorded, not paid yet`
                                        : `Usual rent ${formatPeso(rent)}`}
                                  </p>
                                  {due && (
                                    <p className={due.overdue ? "text-sm font-semibold text-warning" : "text-sm text-muted-foreground"}>
                                      {due.text}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                {record && <StatusBadge kind="payment" status={record.status} />}
                                {record?.status !== "paid" && (
                                  <ConfirmDialog
                                    trigger={
                                      <Button size="sm">
                                        <CheckIcon /> Mark paid
                                      </Button>
                                    }
                                    title={`Mark ${o.full_name} as paid?`}
                                    description={
                                      record
                                        ? `${formatPeso(Number(record.amount))} for ${monthName(month.start)}, paid today.`
                                        : `${formatPeso(rent)} for ${monthName(month.start)}, paid today. For another amount or date, use Other amount.`
                                    }
                                    confirmLabel="Mark paid"
                                    action={
                                      record
                                        ? markPaymentPaidAction.bind(null, record.id)
                                        : savePaymentAction.bind(null, null, {
                                            occupantId: o.id,
                                            kind: "rent",
                                            amount: String(rent),
                                            periodStart: month.start,
                                            periodEnd: month.end,
                                            status: "paid",
                                            paymentDate: today(),
                                            notes: "",
                                          })
                                    }
                                    successMessage="Marked as paid."
                                  />
                                )}
                                {!record && (
                                  <PaymentDialog
                                    occupantOptions={occupantOptions}
                                    defaults={{ occupantId: o.id, amount: String(rent), status: "paid", paymentDate: today() }}
                                    trigger={
                                      <Button variant="outline" size="sm">
                                        <PencilSimpleIcon /> Other amount
                                      </Button>
                                    }
                                  />
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </li>
                  ))}
              </ul>
            </section>
          ))}
      </div>
    </div>
  );
}
