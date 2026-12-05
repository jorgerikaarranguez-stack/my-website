"use client";

import { PrinterIcon, ReceiptIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatDate, formatPeso } from "@/lib/format";

export type ReceiptData = {
  id: string;
  propertyName: string;
  roomName: string;
  occupantName: string;
  /** What the money is for, e.g. "Rent" or "Deposit". */
  kind: string;
  amount: number;
  periodStart: string;
  periodEnd: string;
  paymentDate: string | null;
  notes: string | null;
  landlordName: string;
};

/** A simple rent receipt for a paid record, to print or save as PDF (Print → Save as PDF). */
export function ReceiptDialog({ receipt: r }: { receipt: ReceiptData }) {
  const rows: [string, string][] = [
    ["Received from", r.occupantName],
    ["Payment for", r.kind],
    ["Boarding house", r.propertyName],
    ["Room", r.roomName],
    [
      "For the period",
      `${formatDate(r.periodStart)} to ${formatDate(r.periodEnd)}`,
    ],
    ["Date paid", r.paymentDate ? formatDate(r.paymentDate) : "-"],
  ];
  if (r.notes) rows.push(["Notes", r.notes]);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Receipt for ${r.occupantName}`}
        >
          <ReceiptIcon /> <span className="hidden lg:inline">Receipt</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="print:hidden">
          <DialogTitle>Receipt</DialogTitle>
          <DialogDescription>
            Print it, or choose &quot;Save as PDF&quot; in the print window to
            send it.
          </DialogDescription>
        </DialogHeader>
        <div
          data-print-receipt
          className="rounded-2xl border p-5 text-foreground"
        >
          <p className="text-xs font-semibold text-muted-foreground">
            Receipt no. {r.id.slice(0, 8).toUpperCase()}
          </p>
          <p className="mt-1 text-lg font-bold">{r.propertyName}</p>
          <p className="mt-4 text-3xl font-bold tabular-nums">
            {formatPeso(r.amount)}
          </p>
          <dl className="mt-4 space-y-2 text-sm">
            {rows.map(([k, v]) => (
              <div
                key={k}
                className="flex justify-between gap-4 border-b border-dashed pb-2 last:border-0"
              >
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-sm">Received by: {r.landlordName}</p>
          <p className="mt-8 border-t pt-1 text-xs text-muted-foreground">
            Signature
          </p>
        </div>
        <Button
          type="button"
          onClick={() => window.print()}
          className="print:hidden"
        >
          <PrinterIcon /> Print or save as PDF
        </Button>
      </DialogContent>
    </Dialog>
  );
}
