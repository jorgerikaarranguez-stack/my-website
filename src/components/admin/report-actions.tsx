"use client";

import { ArrowCounterClockwiseIcon, CheckIcon, EyeIcon, XIcon } from "@phosphor-icons/react";

import { ReasonDialog } from "@/components/admin/reason-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { updateReportAction } from "@/server/actions/admin";

/** Moves a report through open → reviewed → resolved/dismissed. */
export function ReportActions({ id, status }: { id: string; status: string }) {
  if (status === "resolved" || status === "dismissed") {
    return (
      <ConfirmDialog
        trigger={<Button variant="ghost" size="sm"><ArrowCounterClockwiseIcon /> Reopen</Button>}
        title="Reopen this report?"
        description="It moves back to the open list."
        confirmLabel="Reopen"
        action={() => updateReportAction(id, { status: "open" })}
        successMessage="Report reopened."
      />
    );
  }

  return (
    <div className="flex flex-wrap gap-1">
      {status === "open" && (
        <ConfirmDialog
          trigger={<Button variant="ghost" size="sm"><EyeIcon /> Mark reviewed</Button>}
          title="Mark as reviewed?"
          description="Use this while you're still looking into it."
          confirmLabel="Mark reviewed"
          action={() => updateReportAction(id, { status: "reviewed" })}
          successMessage="Marked as reviewed."
        />
      )}
      <ReasonDialog
        trigger={<Button variant="outline" size="sm"><CheckIcon /> Resolve</Button>}
        title="Resolve this report"
        description="Record what you did, e.g. suspended the listing or asked the landlord to fix it."
        label="Resolution note"
        confirmLabel="Resolve"
        successMessage="Report resolved."
        action={(note) => updateReportAction(id, { status: "resolved", note })}
      />
      <ReasonDialog
        trigger={<Button variant="ghost" size="sm"><XIcon /> Dismiss</Button>}
        title="Dismiss this report"
        description="Use this when the report isn't valid."
        label="Why is it dismissed? (optional)"
        confirmLabel="Dismiss"
        successMessage="Report dismissed."
        required={false}
        action={(note) => updateReportAction(id, { status: "dismissed", note })}
      />
    </div>
  );
}
