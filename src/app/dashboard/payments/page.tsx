import { CheckIcon, PencilSimpleIcon, PlusIcon, ReceiptIcon, TrashIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";

import { PaymentDialog } from "@/components/dashboard/payment-dialog";
import { ViewTabs } from "@/components/dashboard/view-tabs";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatPeso } from "@/lib/format";
import { deletePaymentAction, markPaymentPaidAction } from "@/server/actions/records";
import { getMyPayments, getOccupantOptions } from "@/server/queries/landlord";

export const metadata: Metadata = { title: "Payment records" };

const FILTERS = ["paid", "pending", "overdue"] as const;

export default async function PaymentsPage({ searchParams }: PageProps<"/dashboard/payments">) {
  const { status: raw } = await searchParams;
  const status = FILTERS.find((s) => s === raw);
  const [payments, occupantOptions] = await Promise.all([getMyPayments({ status }), getOccupantOptions()]);

  const totals = payments.reduce(
    (acc, p) => {
      if (p.status === "paid") acc.paid += Number(p.amount);
      else acc.unpaid += Number(p.amount);
      return acc;
    },
    { paid: 0, unpaid: 0 },
  );

  const addButton = (
    <PaymentDialog
      occupantOptions={occupantOptions}
      trigger={
        <Button className="h-10" disabled={!occupantOptions.length}>
          <PlusIcon /> Record payment
        </Button>
      }
    />
  );

  return (
    <div>
      <PageHeader
        title="Payment records"
        description="Track rent for your own records. Abodee does not collect or process payments."
        actions={addButton}
      />
      <ViewTabs
        label="Payment filters"
        tabs={[
          { label: "All", href: "/dashboard/payments", active: !status },
          ...FILTERS.map((s) => ({
            label: s[0].toUpperCase() + s.slice(1),
            href: `/dashboard/payments?status=${s}`,
            active: status === s,
          })),
        ]}
      />

      {!occupantOptions.length ? (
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
      ) : !payments.length ? (
        <EmptyState icon={ReceiptIcon} title="No payment records here" description="Recorded payments will be listed here." action={addButton} />
      ) : (
        <>
          <dl className="mb-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
            <div>
              <dt className="text-muted-foreground">Paid (shown)</dt>
              <dd className="text-lg font-semibold text-success">{formatPeso(totals.paid)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Pending or overdue (shown)</dt>
              <dd className="text-lg font-semibold text-warning">{formatPeso(totals.unpaid)}</dd>
            </div>
          </dl>
          <div className="overflow-hidden rounded-lg border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Occupant</TableHead>
                  <TableHead className="hidden md:table-cell">Period</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead className="hidden sm:table-cell">Status</TableHead>
                  <TableHead className="text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="whitespace-normal">
                      <p className="font-medium">{p.occupantName}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.propertyName} · {p.roomName}
                      </p>
                      <p className="text-xs text-muted-foreground md:hidden">
                        {formatDate(p.period_start)} – {formatDate(p.period_end)}
                      </p>
                      <div className="mt-1 sm:hidden">
                        <StatusBadge kind="payment" status={p.status} />
                      </div>
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap md:table-cell">
                      {formatDate(p.period_start)} – {formatDate(p.period_end)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-medium">{formatPeso(Number(p.amount))}</TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <StatusBadge kind="payment" status={p.status} />
                      {p.payment_date && <p className="mt-1 text-xs text-muted-foreground">Paid {formatDate(p.payment_date)}</p>}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        {p.status !== "paid" && (
                          <ConfirmDialog
                            trigger={
                              <Button variant="ghost" size="sm" aria-label="Mark paid">
                                <CheckIcon /> <span className="hidden lg:inline">Mark paid</span>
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
                            <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" aria-label="Delete payment">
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
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}
