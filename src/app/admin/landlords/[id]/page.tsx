import { ArrowLeftIcon, BuildingsIcon, EnvelopeSimpleIcon, PhoneIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { LandlordStatusButton } from "@/components/admin/landlord-status-button";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import { getLandlord } from "@/server/queries/admin";

export const metadata: Metadata = { title: "Landlord" };

export default async function LandlordPage({ params }: PageProps<"/admin/landlords/[id]">) {
  const { id } = await params;
  const landlord = await getLandlord(id);
  if (!landlord) notFound();
  const properties = [...landlord.properties].sort((a, b) => b.updated_at.localeCompare(a.updated_at));

  return (
    <div>
      <Link href="/admin/landlords" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon /> All landlords
      </Link>
      <PageHeader
        title={landlord.full_name}
        eyebrow={<StatusBadge kind="account" status={landlord.status} />}
        description={`Joined ${formatDate(landlord.created_at)}`}
        actions={<LandlordStatusButton id={landlord.id} name={landlord.full_name} status={landlord.status} />}
      />

      <div className="mb-8 flex flex-wrap gap-x-6 gap-y-2 rounded-2xl border bg-card shadow-card p-5 text-sm">
        <span className="flex items-center gap-2 break-all"><EnvelopeSimpleIcon className="shrink-0 text-muted-foreground" /> {landlord.email}</span>
        <span className="flex items-center gap-2"><PhoneIcon className="text-muted-foreground" /> {landlord.phone ?? "No phone given"}</span>
      </div>

      <h2 className="mb-4 font-heading text-xl font-semibold">Properties ({properties.length})</h2>
      {!properties.length ? (
        <EmptyState icon={BuildingsIcon} title="No properties" description="This landlord hasn't created any listings yet." />
      ) : (
        <ul className="divide-y rounded-2xl border bg-card shadow-card">
          {properties.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/properties/${p.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-accent/60">
                <span>
                  <span className="font-medium">{p.name}</span>
                  <span className="block text-xs text-muted-foreground">{p.barangays?.name} · updated {formatDate(p.updated_at)}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  {p.archived_at && <Badge variant="secondary">Archived</Badge>}
                  {p.is_featured && <Badge variant="brand">Featured</Badge>}
                  <StatusBadge kind="property" status={p.status} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
