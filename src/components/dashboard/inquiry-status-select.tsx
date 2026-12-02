"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { statusLabel } from "@/components/shared/status-badge";
import { StatusSelect } from "@/components/shared/status-select";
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
    <StatusSelect
      kind="inquiry"
      value={status}
      options={INQUIRY_STATUSES}
      onChange={change}
      disabled={isPending}
      label="Inquiry status"
    />
  );
}
