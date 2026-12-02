import { BuildingsIcon, StarIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";

import { FilterBar } from "@/components/admin/filter-bar";
import { SampleBadge } from "@/components/public/sample-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate } from "@/lib/format";
import { getAdminProperties } from "@/server/queries/admin";

export const metadata: Metadata = { title: "Properties" };

const STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "pending", label: "Pending review" },
  { value: "published", label: "Published" },
  { value: "rejected", label: "Rejected" },
  { value: "suspended", label: "Suspended" },
  { value: "archived", label: "Archived" },
];

export default async function AdminPropertiesPage({ searchParams }: PageProps<"/admin/properties">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const raw = typeof sp.status === "string" ? sp.status : undefined;
  const statusOption = STATUSES.find((s) => s.value === raw)?.value;
  const archived = statusOption === "archived";
  const properties = await getAdminProperties({ q, status: archived ? undefined : statusOption, archived });

  return (
    <div>
      <PageHeader title="Properties" description="Every property on the platform, from every landlord." />
      <FilterBar
        action="/admin/properties"
        q={q}
        placeholder="Search by property name or street"
        select={{ name: "status", label: "Status", value: statusOption, options: STATUSES }}
      />

      {!properties.length ? (
        <EmptyState icon={BuildingsIcon} title="No properties found" description="Try a different search or status." />
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-card shadow-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Property</TableHead>
                <TableHead className="hidden md:table-cell">Landlord</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden lg:table-cell">Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {properties.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="whitespace-normal">
                    <Link href={`/admin/properties/${p.id}`} className="font-medium text-primary hover:underline">
                      {p.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">{p.barangays?.name}</p>
                    <p className="text-xs text-muted-foreground md:hidden">{p.profiles?.full_name}</p>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <Link href={`/admin/landlords/${p.profiles?.id}`} className="hover:underline">
                      {p.profiles?.full_name}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge kind="property" status={p.status} />
                      {p.is_featured && <StarIcon weight="fill" className="text-brand" aria-label="Featured" />}
                      {p.is_sample && <SampleBadge />}
                    </div>
                  </TableCell>
                  <TableCell className="hidden whitespace-nowrap lg:table-cell">{formatDate(p.updated_at)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
