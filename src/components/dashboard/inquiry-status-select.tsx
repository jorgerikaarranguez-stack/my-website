"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { statusLabel } from "@/components/shared/status-badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { INQUIRY_STATUSES } from "@/lib/validations/landlord";
import { setInquiryStatusAction } from "@/server/actions/records";

export function InquiryStatusSelect({ id, status }: { id: string; status: string }) {
  const [isPending, startTransition] = useTransition();

  const change = (value: string) =>
    startTransition(async () => {
      const result = await setInquiryStatusAction(id, value);
      if (result.ok) toast.success(`Marked as ${statusLabel("inquiry", value).toLowerCase()}.`);
      else toast.error(result.error);
    });

  return (
    <Select value={status} onValueChange={change} disabled={isPending}>
      <SelectTrigger className="h-9! w-36" aria-label="Inquiry status">
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {INQUIRY_STATUSES.map((s) => (
          <SelectItem key={s} value={s}>
            {statusLabel("inquiry", s)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
