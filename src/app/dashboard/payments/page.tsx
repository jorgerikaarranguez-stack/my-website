import {
  BedIcon,
  CheckIcon,
  PencilSimpleIcon,
  PlusIcon,
  ReceiptIcon,
  TrashIcon,
} from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { IncomeSummary } from "@/components/dashboard/income-summary";
import { PaymentDialog } from "@/components/dashboard/payment-dialog";
import { ReceiptDialog } from "@/components/dashboard/receipt-dialog";
import { PropertyFilter } from "@/components/dashboard/property-filter";
import { ThisMonthPayments } from "@/components/dashboard/this-month-payments";
import { ViewTabs } from "@/components/dashboard/view-tabs";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { CsvButton } from "@/components/shared/csv-button";
import { EmptyState } from "@/components/shared/empty-state";
import { InitialsAvatar } from "@/components/shared/initials-avatar";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { compareRoomNames, formatDate, formatPeso } from "@/lib/format";
import { PAYMENT_KIND_LABELS, type PaymentKind } from "@/lib/validations/landlord";
import {
  deletePaymentAction,
  markPaymentPaidAction,
} from "@/server/actions/records";
import {
  getMyPayments,
  getMyPropertyOptions,
  getOccupancyByProperty,
  getOccupantOptions,
  type OccupantOption,
  type PaymentRow,
} from "@/server/queries/landlord";

const kindLabel = (kind: string | null | undefined) => PAYMENT_KIND_LABELS[(kind ?? "rent") as PaymentKind] ?? "Rent";

export const metadata: Metadata = { title: "Payment records" };

const FILTERS = ["paid", "pending", "overdue"] as const;

type RoomGroup = { id: string; name: string; payments: PaymentRow[] };
type PropertyGroup = {
  id: string;
  name: string;
  rooms: RoomGroup[];
  count: number;
};

/** Groups payments by property, then by room, keeping the newest-first order inside each room. */
function groupPayments(
  payments: PaymentRow[],
  order: string[],
): PropertyGroup[] {
  const byProperty = new Map<string, PropertyGroup>();
  for (const p of payments) {
    let prop = byProperty.get(p.propertyId);
    if (!prop)
      byProperty.set(
        p.propertyId,
        (prop = {
          id: p.propertyId,
          name: p.propertyName,
          rooms: [],
          count: 0,
        }),
      );
    let room = prop.rooms.find((r) => r.id === p.roomId);
    if (!room)
      prop.rooms.push(
        (room = { id: p.roomId, name: p.roomName, payments: [] }),
      );
    room.payments.push(p);
    prop.count += 1;
  }
  for (const prop of byProperty.values()) {
    prop.rooms.sort((a, b) => compareRoomNames(a.name, b.name));
  }
  return [...byProperty.values()].sort(
    (a, b) => order.indexOf(a.id) - order.indexOf(b.id),
  );
}

export default async function PaymentsPage({
  searchParams,
}: PageProps<"/dashboard/payments">) {
  const { status: rawStatus, property: rawProperty } = await searchParams;
  const status = FILTERS.find((s) => s === rawStatus);
  // No status in the link = the "This month" checklist; ?status=all = every record.
  const monthView = !status && rawStatus !== "all";
  const propertyOptions = await getMyPropertyOptions();
  const propertyId = propertyOptions.find((o) => o.id === rawProperty)?.id;

  const [payments, occupantOptions, occupancy, user] = await Promise.all([
    getMyPayments({ status, propertyId }),
    getOccupantOptions(),
    monthView ? getOccupancyByProperty() : Promise.resolve([]),
    getCurrentUser(),
  ]);
  const landlordName = user?.fullName ?? "";
  const csvRows = payments.map((p) => ({
    Property: p.propertyName,
    Room: p.roomName,
    Occupant: p.occupantName,
    Type: kindLabel(p.kind),
    Amount: Number(p.amount),
    "Period start": p.period_start,
    "Period end": p.period_end,
    Status: p.status,
    "Date paid": p.payment_date ?? "",
    Notes: p.notes ?? "",
  }));
  const monthProperties = occupancy.filter(
    (p) => !propertyId || p.id === propertyId,
  );
  const hasCurrentOccupants = occupantOptions.some((o) => o.current);
  const groups = groupPayments(
    payments,
    propertyOptions.map((o) => o.id),
  );

  const totals = payments.reduce(
    (acc, p) => {
      if (p.status === "paid") acc.paid += Number(p.amount);
      else acc.unpaid += Number(p.amount);
      return acc;
    },
    { paid: 0, unpaid: 0 },
  );

  const withProperty = (s?: string) => {
    const params = new URLSearchParams();
    if (s) params.set("status", s);
    if (propertyId) params.set("property", propertyId);
    return `/dashboard/payments${params.size ? `?${params}` : ""}`;
  };

  const addButton = (
    <PaymentDialog
      occupantOptions={occupantOptions}
      trigger={
        <Button disabled={!hasCurrentOccupants}>
          <PlusIcon /> Record payment
        </Button>
      }
    />
  );

  return (
    <div>
      <PageHeader
        icon={ReceiptIcon}
        title="Payment records"
        description="Track rent for your own records, grouped by property and room. Abodee does not collect or process payments."
        actions={addButton}
      />

      <div className="mb-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <ViewTabs
          label="Payment status"
          tabs={[
            { label: "This month", href: withProperty(), active: monthView },
            {
              label: "All records",
              href: withProperty("all"),
              active: rawStatus === "all",
            },
            ...FILTERS.map((s) => ({
              label: s[0].toUpperCase() + s.slice(1),
              href: withProperty(s),
              active: status === s,
            })),
          ]}
        />
        {propertyOptions.length > 1 && (
          <div className="mb-6">
            <Suspense>
              <PropertyFilter options={propertyOptions} value={propertyId} />
            </Suspense>
          </div>
        )}
      </div>

      {!occupantOptions.length || (monthView && !hasCurrentOccupants) ? (
        <EmptyState
          icon={ReceiptIcon}
          title="Add an occupant first"
          description="Payments are recorded for the people living in your rooms."
          action={
            <Button asChild variant="outline">
              <Link href="/dashboard/occupants">Go to occupants</Link>
            </Button>
          }
        />
      ) : monthView ? (
        <ThisMonthPayments
          properties={monthProperties}
          payments={payments}
          occupantOptions={occupantOptions}
        />
      ) : !payments.length ? (
        <EmptyState
          icon={ReceiptIcon}
          title="No payment records here"
          description={
            status || propertyId
              ? "Try another status or property."
              : "Recorded payments will be listed here."
          }
          action={addButton}
        />
      ) : (
        <>
          {rawStatus === "all" && <IncomeSummary payments={payments} />}
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <dl className="grid grid-cols-2 gap-3 sm:max-w-xl">
              <div className="rounded-3xl bg-success-muted px-5 py-4">
                <dt className="text-sm font-medium text-foreground/80">
                  Paid (shown)
                </dt>
                <dd className="mt-1 text-2xl font-bold text-success tabular-nums">
                  {formatPeso(totals.paid)}
                </dd>
              </div>
              <div className="rounded-3xl bg-warning-muted px-5 py-4">
                <dt className="text-sm font-medium text-foreground/80">
                  Pending or overdue (shown)
                </dt>
                <dd className="mt-1 text-2xl font-bold text-warning tabular-nums">
                  {formatPeso(totals.unpaid)}
                </dd>
              </div>
            </dl>
            <CsvButton
              rows={csvRows}
              filename={`abodee-payments-${new Date().toISOString().slice(0, 10)}.csv`}
            />
          </div>

          <div className="space-y-8">
            {groups.map((property) => (
              <section
                key={property.id}
                aria-labelledby={`pay-${property.id}`}
                className="surface"
              >
                <header className="flex flex-wrap items-baseline justify-between gap-2 border-b px-5 py-4">
                  <h2
                    id={`pay-${property.id}`}
                    className="text-lg font-semibold"
                  >
                    {property.name}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {property.count}{" "}
                    {property.count === 1 ? "record" : "records"}
                  </p>
                </header>
                <ul className="divide-y">
                  {property.rooms.map((room) => (
                    <li key={room.id} className="px-5 py-4">
                      <h3 className="mb-3 flex items-center gap-3 font-semibold">
                        <span className="flex size-9 items-center justify-center rounded-full bg-olive-muted text-olive-strong">
                          <BedIcon className="size-5" aria-hidden />
                        </span>
                        {room.name}
                      </h3>
                      <ul className="space-y-2">
                        {room.payments.map((p) => (
                          <PaymentItem
                            key={p.id}
                            payment={p}
                            occupantOptions={occupantOptions}
                            landlordName={landlordName}
                          />
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function PaymentItem({
  payment: p,
  occupantOptions,
  landlordName,
}: {
  payment: PaymentRow;
  occupantOptions: OccupantOption[];
  landlordName: string;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/60 p-3">
      <div className="flex min-w-0 items-center gap-3">
        <InitialsAvatar name={p.occupantName} />
        <div className="min-w-0">
          <p className="font-medium">
            {p.occupantName}{" "}
            <span className="ml-1 font-semibold tabular-nums">
              {formatPeso(Number(p.amount))}
            </span>
            <span className="ml-2 rounded-full bg-card px-2.5 py-0.5 align-middle text-xs font-semibold">
              {kindLabel(p.kind)}
            </span>
          </p>
          <p className="text-sm text-muted-foreground">
            {formatDate(p.period_start)} – {formatDate(p.period_end)}
            {p.payment_date && `, paid ${formatDate(p.payment_date)}`}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <StatusBadge kind="payment" status={p.status} />
        {p.status === "paid" && (
          <ReceiptDialog
            receipt={{
              id: p.id,
              propertyName: p.propertyName,
              roomName: p.roomName,
              occupantName: p.occupantName,
              kind: kindLabel(p.kind),
              amount: Number(p.amount),
              periodStart: p.period_start,
              periodEnd: p.period_end,
              paymentDate: p.payment_date,
              notes: p.notes,
              landlordName,
            }}
          />
        )}
        {p.status !== "paid" && (
          <ConfirmDialog
            trigger={
              <Button variant="ghost" size="sm" aria-label="Mark paid">
                <CheckIcon />{" "}
                <span className="hidden lg:inline">Mark paid</span>
              </Button>
            }
            title="Mark as paid today?"
            description={`${formatPeso(Number(p.amount))} from ${p.occupantName}. To use another date, edit the record instead.`}
            confirmLabel="Mark paid"
            action={markPaymentPaidAction.bind(null, p.id)}
            successMessage="Marked as paid."
          />
        )}
        <PaymentDialog
          occupantOptions={occupantOptions}
          payment={{
            id: p.id,
            values: {
              occupantId: p.occupant_id,
              kind: (p.kind ?? "rent") as PaymentKind,
              amount: String(p.amount),
              periodStart: p.period_start,
              periodEnd: p.period_end,
              status: p.status as "paid" | "pending" | "overdue",
              paymentDate: p.payment_date ?? "",
              notes: p.notes ?? "",
            },
          }}
          trigger={
            <Button variant="ghost" size="sm" aria-label="Edit payment">
              <PencilSimpleIcon />
            </Button>
          }
        />
        <ConfirmDialog
          trigger={
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              aria-label="Delete payment"
            >
              <TrashIcon />
            </Button>
          }
          title="Delete this payment record?"
          description="This cannot be undone."
          confirmLabel="Delete"
          destructive
          action={deletePaymentAction.bind(null, p.id)}
          successMessage="Payment record deleted."
        />
      </div>
    </li>
  );
}
