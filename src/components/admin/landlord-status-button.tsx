"use client";

import { ArrowCounterClockwiseIcon, ProhibitIcon } from "@phosphor-icons/react";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { setLandlordStatusAction } from "@/server/actions/admin";

export function LandlordStatusButton({ id, name, status }: { id: string; name: string; status: string }) {
  if (status === "suspended") {
    return (
      <ConfirmDialog
        trigger={<Button variant="outline"><ArrowCounterClockwiseIcon /> Reactivate account</Button>}
        title={`Reactivate ${name}?`}
        description="They regain access to their dashboard, and their published listings become visible again."
        confirmLabel="Reactivate"
        action={() => setLandlordStatusAction(id, "active")}
        successMessage="Account reactivated."
      />
    );
  }
  return (
    <ConfirmDialog
      trigger={<Button variant="ghost" className="text-destructive hover:bg-destructive-muted hover:text-destructive"><ProhibitIcon /> Suspend account</Button>}
      title={`Suspend ${name}?`}
      description="They can still log in but can't manage anything, and all their listings are hidden from the public immediately. Their data is kept, and you can reactivate the account anytime."
      confirmLabel="Suspend account"
      destructive
      action={() => setLandlordStatusAction(id, "suspended")}
      successMessage="Account suspended. Their listings are hidden."
    />
  );
}
