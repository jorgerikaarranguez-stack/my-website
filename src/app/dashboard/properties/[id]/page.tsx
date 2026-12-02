import { notFound } from "next/navigation";

import { PropertyForm } from "@/components/dashboard/property-form";
import { getMyProperty } from "@/server/queries/landlord";
import { getLookups } from "@/server/queries/listings";

export default async function PropertyDetailsPage({ params }: PageProps<"/dashboard/properties/[id]">) {
  const { id } = await params;
  const [property, { barangays, amenities }] = await Promise.all([getMyProperty(id), getLookups()]);
  if (!property) notFound();

  return (
    <div className="max-w-3xl">
      <PropertyForm
        barangays={barangays}
        amenities={amenities}
        property={{
          id: property.id,
          status: property.status,
          values: {
            name: property.name,
            description: property.description,
            barangayId: String(property.barangay_id),
            streetAddress: property.street_address,
            houseRules: property.house_rules ?? "",
            contactName: property.contact_name ?? "",
            contactPhone: property.contact_phone ?? "",
            contactEmail: property.contact_email ?? "",
            facebookUrl: property.facebook_url ?? "",
            amenityIds: property.amenityIds,
          },
        }}
      />
    </div>
  );
}
