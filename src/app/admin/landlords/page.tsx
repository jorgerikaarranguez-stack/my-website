import { UsersThreeIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";

import { FilterBar } from "@/components/admin/filter-bar";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { InitialsAvatar } from "@/components/shared/initials-avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate } from "@/lib/format";
import { avatarUrl } from "@/lib/photos";
import { getLandlords } from "@/server/queries/admin";

export const metadata: Metadata = { title: "Landlords" };

export default async function LandlordsPage({ searchParams }: PageProps<"/admin/landlords">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const status = sp.status === "active" || sp.status === "suspended" ? sp.status : undefined;
  const landlords = await getLandlords({ q, status });

  return (
    <div>
      <PageHeader icon={UsersThreeIcon} title="Landlords" description="Registered landlord accounts and their listings." />
      <FilterBar
        action="/admin/landlords"
        q={q}
        placeholder="Search by name or email"
        select={{
          name: "status",
          label: "Account",
          value: status,
          options: [
            { value: "active", label: "Active" },
            { value: "suspended", label: "Suspended" },
          ],
        }}
      />
      {!landlords.length ? (
        <EmptyState icon={UsersThreeIcon} title="No landlords found" description="Try a different search." />
      ) : (
        <div className="overflow-hidden surface">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Landlord</TableHead>
                <TableHead>Listings</TableHead>
                <TableHead>Account</TableHead>
                <TableHead className="hidden md:table-cell">Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {landlords.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="whitespace-normal">
                    <div className="flex items-center gap-3">
                      <InitialsAvatar name={l.full_name} src={avatarUrl(l.avatar_path)} className="size-10" />
                      <div className="min-w-0">
                        <Link href={`/admin/landlords/${l.id}`} className="font-semibold hover:underline">
                          {l.full_name}
                        </Link>
                        <p className="max-w-[12rem] truncate text-sm text-muted-foreground sm:max-w-none" title={l.email}>{l.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {l.propertyCount} <span className="text-muted-foreground">({l.publishedCount} live)</span>
                  </TableCell>
                  <TableCell>
                    <StatusBadge kind="account" status={l.status} />
                  </TableCell>
                  <TableCell className="hidden whitespace-nowrap md:table-cell">{formatDate(l.created_at)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
