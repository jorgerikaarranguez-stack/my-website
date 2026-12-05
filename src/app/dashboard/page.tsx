import {
  BedIcon,
  BuildingsIcon,
  ChatCircleTextIcon,
  DoorOpenIcon,
  HouseLineIcon,
  MegaphoneIcon,
  PlusIcon,
  ReceiptIcon,
  UsersIcon,
} from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";

import { DashboardGreeting } from "@/components/shared/dashboard-greeting";
import { EmptyState } from "@/components/shared/empty-state";
import { QuickActions } from "@/components/shared/quick-actions";
import { StatCard, StatGroup } from "@/components/shared/stat-card";
import { PropertySummaryCard } from "@/components/dashboard/property-summary-card";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { avatarUrl } from "@/lib/photos";
import { getLandlordOverview } from "@/server/queries/landlord";

export const metadata: Metadata = { title: "Dashboard" };

export default async function LandlordDashboardPage() {
  const { user, properties, summary, announcements } = await getLandlordOverview();
  // Rooms are edited per property: with one property go straight to its rooms, otherwise pick the property first.
  const roomsHref = properties.length === 1 ? `/dashboard/properties/${properties[0].id}/rooms` : "/dashboard/properties";

  return (
    <div className="space-y-10">
      <DashboardGreeting
        name={user.fullName}
        avatarUrl={avatarUrl(user.avatarPath)}
        title="Your boarding houses"
        description="Rooms, vacancies and new inquiries for each property."
        actions={
          <Button asChild>
            <Link href="/dashboard/properties/new">
              <PlusIcon /> Add property
            </Link>
          </Button>
        }
      />

      {summary.newInquiries > 0 && (
        <Link
          href="/dashboard/inquiries?status=new"
          className="flex items-center gap-4 rounded-3xl bg-warning-muted p-5 transition-colors hover:bg-warning-muted/70 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-card text-warning">
            <ChatCircleTextIcon className="size-[1.375rem]" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">
              You have {summary.newInquiries} new {summary.newInquiries === 1 ? "inquiry" : "inquiries"}
            </span>
            <span className="block text-sm text-foreground/80">People are waiting for your reply. Tap to read them.</span>
          </span>
        </Link>
      )}

      {announcements.length > 0 && (
        <section aria-label="Announcements" className="space-y-3">
          {announcements.map((a) => (
            <div key={a.id} className="flex gap-4 rounded-3xl bg-info-muted p-5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-card text-info">
                <MegaphoneIcon className="size-[1.375rem]" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="font-semibold">{a.title}</p>
                <p className="mt-0.5 text-sm whitespace-pre-line text-foreground/85">{a.body}</p>
                {a.published_at && <p className="mt-1 text-xs text-muted-foreground">{formatDate(a.published_at)}</p>}
              </div>
            </div>
          ))}
        </section>
      )}

      <QuickActions
        label="Shortcuts"
        actions={[
          { href: "/dashboard/properties/new", label: "Add a property", icon: HouseLineIcon },
          { href: "/dashboard/inquiries?status=new", label: "Reply to inquiries", icon: ChatCircleTextIcon },
          { href: "/dashboard/occupants", label: "Manage occupants", icon: UsersIcon },
          { href: "/dashboard/payments", label: "Record a payment", icon: ReceiptIcon },
        ]}
      />

      {/* Account-wide summary: every number shown on its own, never combined. */}
      <section aria-labelledby="summary-heading" className="space-y-4">
        <h2 id="summary-heading" className="text-xl font-semibold">
          All properties
        </h2>
        <StatGroup>
          <StatCard label="Properties" value={summary.properties} icon={BuildingsIcon} href="/dashboard/properties" />
          <StatCard label="Total rooms" value={summary.totalRooms} icon={BedIcon} href={roomsHref} />
          <StatCard
            label="Vacant rooms"
            value={summary.vacantRooms}
            icon={DoorOpenIcon}
            href={roomsHref}
            hint={summary.totalRooms ? `${summary.vacantRooms} of ${summary.totalRooms} rooms` : undefined}
          />
          <StatCard
            label="Occupied rooms"
            value={summary.occupiedRooms}
            icon={UsersIcon}
            href="/dashboard/occupants"
            hint={summary.totalRooms ? `${summary.occupiedRooms} of ${summary.totalRooms} rooms` : undefined}
          />
          <StatCard
            label="New inquiries"
            value={summary.newInquiries}
            icon={ChatCircleTextIcon}
            href="/dashboard/inquiries?status=new"
            tone={summary.newInquiries ? "attention" : "default"}
            hint={summary.newInquiries ? "Waiting for a reply" : "All caught up"}
          />
        </StatGroup>
      </section>

      {/* One card per property. */}
      <section aria-labelledby="properties-heading" className="space-y-4">
        <h2 id="properties-heading" className="text-xl font-semibold">
          By property
        </h2>
        {properties.length === 0 ? (
          <EmptyState
            icon={BuildingsIcon}
            title="Add your first property"
            description="Each property gets its own card here with its rooms, vacancies, and inquiries."
            action={
              <Button asChild>
                <Link href="/dashboard/properties/new">
                  <PlusIcon /> Add property
                </Link>
              </Button>
            }
          />
        ) : (
          <ul className="grid gap-5 xl:grid-cols-2">
            {properties.map((p) => (
              <li key={p.id}>
                <PropertySummaryCard property={p} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
