import { ProhibitIcon } from "@phosphor-icons/react/ssr";

import { requireRole, type UserRole } from "@/lib/auth";

/**
 * Server-side gate for a whole dashboard area. Runs on every request:
 * redirects logged-out users and wrong roles, and blocks suspended accounts.
 * (RLS in the database is the final guarantee; this is the second layer.)
 */
export async function RoleGuard({ role, children }: { role: UserRole; children: React.ReactNode }) {
  const user = await requireRole(role);

  if (user.status === "suspended") {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border bg-card shadow-card p-8 text-center">
        <ProhibitIcon className="mx-auto size-10 text-destructive" />
        <h1 className="mt-4 font-heading text-2xl font-semibold">Account suspended</h1>
        <p className="mt-2 text-muted-foreground">
          Your account has been suspended by the Abodee administrator, and your listings are hidden
          from the public. Please contact the administrator if you believe this is a mistake.
        </p>
      </div>
    );
  }

  return children;
}
