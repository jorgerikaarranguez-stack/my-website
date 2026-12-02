import { notFound } from "next/navigation";

import { PhotoManager } from "@/components/dashboard/photo-manager";
import { getMyProperty } from "@/server/queries/landlord";

export default async function PropertyPhotosPage({ params }: PageProps<"/dashboard/properties/[id]/photos">) {
  const { id } = await params;
  const property = await getMyProperty(id);
  if (!property) notFound();

  return (
    <PhotoManager
      landlordId={property.landlord_id}
      propertyId={property.id}
      propertyStatus={property.status}
      photos={property.photos}
    />
  );
}
