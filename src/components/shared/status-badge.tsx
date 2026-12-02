import { Badge } from "@/components/ui/badge";

type Variant = "success" | "warning" | "destructive" | "info" | "secondary" | "brand";

/** One place that decides how every status in the app looks. */
const STATUS_STYLES: Record<string, Record<string, { label: string; variant: Variant }>> = {
  property: {
    draft: { label: "Draft", variant: "secondary" },
    pending: { label: "Pending review", variant: "warning" },
    published: { label: "Published", variant: "success" },
    rejected: { label: "Rejected", variant: "destructive" },
    suspended: { label: "Suspended", variant: "destructive" },
  },
  room: {
    available: { label: "Available", variant: "success" },
    occupied: { label: "Occupied", variant: "info" },
    unavailable: { label: "Unavailable", variant: "secondary" },
  },
  inquiry: {
    new: { label: "New", variant: "warning" },
    responded: { label: "Responded", variant: "info" },
    resolved: { label: "Resolved", variant: "success" },
    archived: { label: "Archived", variant: "secondary" },
  },
  payment: {
    paid: { label: "Paid", variant: "success" },
    pending: { label: "Pending", variant: "warning" },
    overdue: { label: "Overdue", variant: "destructive" },
  },
  report: {
    open: { label: "Open", variant: "warning" },
    reviewed: { label: "Reviewed", variant: "info" },
    resolved: { label: "Resolved", variant: "success" },
    dismissed: { label: "Dismissed", variant: "secondary" },
  },
  account: {
    active: { label: "Active", variant: "success" },
    suspended: { label: "Suspended", variant: "destructive" },
  },
};

export type StatusKind = keyof typeof STATUS_STYLES;

export function statusLabel(kind: StatusKind, status: string): string {
  return STATUS_STYLES[kind]?.[status]?.label ?? status;
}

/** The colour family of a status (used by the coloured status dropdown). */
export function statusVariant(kind: StatusKind, status: string): Variant {
  return STATUS_STYLES[kind]?.[status]?.variant ?? "secondary";
}

export function StatusBadge({ kind, status }: { kind: StatusKind; status: string }) {
  const style = STATUS_STYLES[kind]?.[status] ?? { label: status, variant: "secondary" as const };
  return (
    <Badge variant={style.variant}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {style.label}
    </Badge>
  );
}
