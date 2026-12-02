"use client";

import { ArrowCounterClockwiseIcon, CheckIcon, ProhibitIcon, StarIcon, XIcon } from "@phosphor-icons/react";

import { ReasonDialog } from "@/components/admin/reason-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  approveListingAction,
  reinstateListingAction,
  rejectListingAction,
  setFeaturedAction,
  suspendListingAction,
} from "@/server/actions/admin";

type Props = {
  property: { id: string; name: string; status: string; is_featured: boolean; archived_at: string | null };
};

/** The moderation buttons that make sense for a listing's current state. */
export function ModerationActions({ property }: Props) {
  const { id, name, status, is_featured: featured } = property;
  if (property.archived_at) return <p className="text-sm text-muted-foreground">Archived by the landlord.</p>;

  return (
    <div className="flex flex-wrap gap-2">
      {status === "pending" && (
        <>
          <ConfirmDialog
            trigger={<Button><CheckIcon /> Approve</Button>}
            title={`Approve ${name}?`}
            description="It will be published on Abodee immediately."
            confirmLabel="Approve and publish"
            action={() => approveListingAction(id)}
            successMessage="Listing approved and published."
          />
          <ReasonDialog
            trigger={<Button variant="outline"><XIcon /> Reject</Button>}
            title={`Reject ${name}?`}
            description="The landlord sees your reason and can fix the listing and resubmit."
            label="Reason for rejection"
            hint="Be specific, e.g. “Photos don't show the rooms” or “Price is missing for Room 2.”"
            confirmLabel="Reject listing"
            successMessage="Listing rejected. The landlord can see your reason."
            action={(reason) => rejectListingAction(id, reason)}
            destructive
          />
        </>
      )}

      {status === "published" && (
        <ConfirmDialog
          trigger={
            <Button variant="outline">
              <StarIcon weight={featured ? "fill" : "regular"} className={featured ? "text-brand" : undefined} />
              {featured ? "Unfeature" : "Feature on homepage"}
            </Button>
          }
          title={featured ? "Remove from featured?" : "Feature this listing?"}
          description={
            featured
              ? "It stays published but no longer appears in the homepage's featured section."
              : "It will appear in the “Featured boarding houses” section of the homepage."
          }
          confirmLabel={featured ? "Unfeature" : "Feature"}
          action={() => setFeaturedAction(id, !featured)}
          successMessage={featured ? "Removed from featured." : "Listing featured."}
        />
      )}

      {(status === "published" || status === "pending") && (
        <ReasonDialog
          trigger={<Button variant="ghost" className="text-destructive hover:bg-destructive-muted hover:text-destructive"><ProhibitIcon /> Suspend</Button>}
          title={`Suspend ${name}?`}
          description="The listing is removed from the public site immediately. The landlord can't republish it until you reinstate it."
          label="Reason for suspension"
          hint="Shown to the landlord."
          confirmLabel="Suspend listing"
          successMessage="Listing suspended."
          action={(reason) => suspendListingAction(id, reason)}
          destructive
        />
      )}

      {status === "suspended" && (
        <ConfirmDialog
          trigger={<Button variant="outline"><ArrowCounterClockwiseIcon /> Reinstate</Button>}
          title={`Reinstate ${name}?`}
          description="The listing is published again immediately."
          confirmLabel="Reinstate"
          action={() => reinstateListingAction(id)}
          successMessage="Listing reinstated."
        />
      )}
    </div>
  );
}
