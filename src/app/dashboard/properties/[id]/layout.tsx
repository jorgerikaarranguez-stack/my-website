import {
  ArrowLeftIcon,
  ArrowSquareOutIcon,
  HouseLineIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ListingChecklist } from "@/components/dashboard/listing-checklist";
import { PropertyStatusActions } from "@/components/dashboard/property-status-actions";
import { PropertyTabs } from "@/components/dashboard/property-tabs";
import { SampleBadge } from "@/components/public/sample-badge";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { getMyProperty } from "@/server/queries/landlord";

const STATUS_HELP: Record<string, string> = {
  draft: "Only you can see this listing. Add rooms and photos, then submit it for review.",
  pending: "Waiting for the administrator to review. You can still edit rooms and prices.",
  published: "Live on Abodee. Room, price, availability, and contact changes appear immediately.",
};

export default async function PropertyLayout({ children, params }: LayoutProps<"/dashboard/properties/[id]">) {
  const { id } = await params;
  const property = await getMyProperty(id);
  if (!property) notFound();

  return (
    <div>
      <Link
        href="/dashboard/properties"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon /> My properties
      </Link>

      <PageHeader icon={HouseLineIcon}
        title={property.name}
        eyebrow={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge kind="property" status={property.status} />
            {property.archived_at && <Badge variant="secondary">Archived</Badge>}
            {property.is_sample && <SampleBadge />}
          </div>
        }
        description={
          property.status === "published" && !property.archived_at ? (
            <Link
              href={`/properties/${property.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              View public listing <ArrowSquareOutIcon />
            </Link>
          ) : undefined
        }
        actions={<PropertyStatusActions property={property} />}
      />

      {(property.status === "rejected" || property.status === "suspended") && (
        <div role="alert" className="mb-6 flex gap-3 rounded-xl border border-destructive/20 bg-destructive-muted p-4 text-sm">
          <WarningCircleIcon className="mt-0.5 size-5 shrink-0 text-destructive" />
          <div>
            <p className="font-semibold text-destructive">
              {property.status === "rejected" ? "The administrator rejected this listing" : "This listing is suspended"}
            </p>
            <p className="mt-1 text-foreground/80">{property.moderation_note}</p>
            {property.status === "rejected" && (
              <p className="mt-1 text-foreground/80">Update the listing, then submit it for review again.</p>
            )}
          </div>
        </div>
      )}
      {STATUS_HELP[property.status] && !property.archived_at && (
        <p className="mb-6 text-sm text-muted-foreground">{STATUS_HELP[property.status]}</p>
      )}

      {!property.archived_at && (
        <ListingChecklist
          propertyId={property.id}
          status={property.status}
          roomCount={property.activeRoomCount}
          photoCount={property.photos.length}
        />
      )}
      <PropertyTabs propertyId={property.id} counts={{ photos: property.photos.length }} />
      {children}
    </div>
  );
}
