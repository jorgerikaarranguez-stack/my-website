import { HouseLineIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";

import { PropertyForm } from "@/components/dashboard/property-form";
import { PageHeader } from "@/components/shared/page-header";
import { getLookups } from "@/server/queries/listings";

export const metadata: Metadata = { title: "Add property" };

export default async function NewPropertyPage() {
  const { barangays, amenities } = await getLookups();
  return (
    <div className="max-w-3xl">
      <PageHeader icon={HouseLineIcon}
        title="Add a property"
        description="Start with the basics. You'll add rooms and photos next, then submit it for review."
      />
      <PropertyForm barangays={barangays} amenities={amenities} />
    </div>
  );
}
