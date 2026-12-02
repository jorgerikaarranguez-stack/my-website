import {
  BedIcon,
  BuildingsIcon,
  ChatCircleTextIcon,
  CheckCircleIcon,
  ClockCounterClockwiseIcon,
  DoorOpenIcon,
  MegaphoneIcon,
  PlusIcon,
} from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { getLandlordOverview } from "@/server/queries/landlord";

export const metadata: Metadata = { title: "Dashboard" };

export default async function LandlordDashboardPage() {
  const { user, stats, activity, announcements } = await getLandlordOverview();

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Welcome, ${user.fullName.split(" ")[0]}`}
        description="Here's how your listings are doing."
        actions={
          <Button asChild className="h-10">
            <Link href="/dashboard/properties/new">
              <PlusIcon /> Add property
            </Link>
          </Button>
        }
      />

      {announcements.length > 0 && (
        <section aria-label="Announcements" className="space-y-2">
          {announcements.map((a) => (
            <div key={a.id} className="flex gap-3 rounded-lg border border-info/20 bg-info-muted p-4">
              <MegaphoneIcon className="mt-0.5 size-5 shrink-0 text-info" aria-hidden />
              <div className="min-w-0">
                <p className="font-semibold">{a.title}</p>
                <p className="mt-0.5 text-sm whitespace-pre-line text-foreground/80">{a.body}</p>
                {a.published_at && <p className="mt-1 text-xs text-muted-foreground">{formatDate(a.published_at)}</p>}
              </div>
            </div>
          ))}
        </section>
      )}

      <section aria-label="Summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Properties"
          value={stats.properties}
          icon={BuildingsIcon}
          hint={`${stats.published} published · ${stats.pending} pending review`}
          href="/dashboard/properties"
        />
        <StatCard label="Total rooms" value={stats.rooms} icon={BedIcon} />
        <StatCard label="Available rooms" value={stats.available} icon={DoorOpenIcon} />
        <StatCard label="Occupied rooms" value={stats.occupied} icon={CheckCircleIcon} href="/dashboard/occupants" />
        <StatCard
          label="New inquiries"
          value={stats.newInquiries}
          icon={ChatCircleTextIcon}
          hint={stats.newInquiries ? "Waiting for your reply" : "You're all caught up"}
          href="/dashboard/inquiries?status=new"
        />
      </section>

      <section className="rounded-lg border bg-card">
        <h2 className="flex items-center gap-2 border-b px-5 py-4 font-semibold">
          <ClockCounterClockwiseIcon className="text-muted-foreground" aria-hidden /> Recent activity
        </h2>
        {activity.length ? (
          <ul className="divide-y">
            {activity.map((item) => (
              <li key={item.id}>
                <Link href={item.href} className="flex items-center justify-between gap-4 px-5 py-3 text-sm hover:bg-accent/60">
                  <span>{item.text}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatDate(item.at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">
            New inquiries and payment records will show up here.
          </p>
        )}
      </section>
    </div>
  );
}
