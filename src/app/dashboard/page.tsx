import type { Metadata } from "next";

import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Dashboard" };

// Temporary landing page: the full overview (stats, recent activity,
// announcements) is built in Phase 5.
export default async function LandlordDashboardPage() {
  const user = await getCurrentUser(); // already verified by RoleGuard in the layout

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Welcome, {user?.fullName.split(" ")[0]}
        </h1>
        <p className="text-muted-foreground">This is your landlord dashboard.</p>
      </header>
      <div className="rounded-lg border bg-card p-6 text-sm text-muted-foreground">
        Property, room, inquiry, and payment management will appear here in Phase 5.
      </div>
    </div>
  );
}
