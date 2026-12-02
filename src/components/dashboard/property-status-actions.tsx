"use client";

import {
  ArchiveIcon,
  ArrowCounterClockwiseIcon,
  EyeSlashIcon,
  PaperPlaneTiltIcon,
  TrashIcon,
  XCircleIcon,
} from "@phosphor-icons/react";
import { useRouter } from "next/navigation";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  archivePropertyAction,
  changePropertyStatusAction,
  deletePropertyAction,
} from "@/server/actions/properties";

type Props = {
  property: { id: string; name: string; status: string; archived_at: string | null; published_at: string | null };
};

/** The listing workflow buttons available for the property's current state. */
export function PropertyStatusActions({ property }: Props) {
  const router = useRouter();
  const { id, name, status } = property;
  const archived = !!property.archived_at;
  const deletable = !property.published_at && (status === "draft" || status === "rejected");

  if (archived) {
    return (
      <ConfirmDialog
        trigger={<Button variant="outline"><ArrowCounterClockwiseIcon /> Restore</Button>}
        title={`Restore ${name}?`}
        description="It comes back as a draft. Submit it for review again when you're ready to publish."
        confirmLabel="Restore"
        action={() => archivePropertyAction(id, false)}
        successMessage="Property restored as a draft."
      />
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {(status === "draft" || status === "rejected") && (
        <ConfirmDialog
          trigger={<Button><PaperPlaneTiltIcon /> Submit for review</Button>}
          title="Submit for review?"
          description="The administrator will check your listing. You'll see the result here, usually within a few days."
          confirmLabel="Submit"
          action={() => changePropertyStatusAction(id, "submit")}
          successMessage="Submitted for review."
        />
      )}
      {status === "pending" && (
        <ConfirmDialog
          trigger={<Button variant="outline"><XCircleIcon /> Withdraw</Button>}
          title="Withdraw from review?"
          description="Your listing goes back to draft so you can keep editing."
          confirmLabel="Withdraw"
          action={() => changePropertyStatusAction(id, "withdraw")}
          successMessage="Withdrawn — the listing is a draft again."
        />
      )}
      {status === "published" && (
        <ConfirmDialog
          trigger={<Button variant="outline"><EyeSlashIcon /> Hide listing</Button>}
          title="Hide this listing?"
          description="It disappears from the public site and becomes a draft. To show it again you'll need to submit it for review."
          confirmLabel="Hide listing"
          action={() => changePropertyStatusAction(id, "unpublish")}
          successMessage="Listing hidden."
        />
      )}
      {status !== "suspended" && (
        <ConfirmDialog
          trigger={<Button variant="outline"><ArchiveIcon /> Archive</Button>}
          title={`Archive ${name}?`}
          description="Archived properties are hidden from the public and from your main list. Rooms, occupants, payments, and inquiries are kept, and you can restore it anytime."
          confirmLabel="Archive"
          action={() => archivePropertyAction(id, true)}
          successMessage="Property archived."
        />
      )}
      {deletable && (
        <ConfirmDialog
          trigger={<Button variant="ghost" className="text-destructive hover:bg-destructive-muted hover:text-destructive"><TrashIcon /> Delete</Button>}
          title={`Delete ${name} permanently?`}
          description="This removes the draft, its rooms, and its photos. It cannot be undone."
          confirmLabel="Delete permanently"
          destructive
          action={async () => {
            const result = await deletePropertyAction(id);
            if (result.ok) router.push("/dashboard/properties");
            return result;
          }}
          successMessage="Property deleted."
        />
      )}
    </div>
  );
}
