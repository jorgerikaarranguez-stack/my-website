import type { Metadata } from "next";

import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin" };

// Temporary landing page: the platform overview is built in Phase 6.
export default async function AdminDashboardPage() {
  const user = await getCurrentUser(); // already verified by RoleGuard in the layout

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Administrator</h1>
        <p className="text-muted-foreground">Signed in as {user?.email}.</p>
      </header>
      <div className="rounded-lg border bg-card p-6 text-sm text-muted-foreground">
        Landlord management, listing approvals, reports, and announcements will appear here in Phase 6.
      </div>
    </div>
  );
}
