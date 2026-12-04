import { UserCircleIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";

import { AvatarUploader } from "@/components/shared/avatar-uploader";
import { PageHeader } from "@/components/shared/page-header";
import { requireRole } from "@/lib/auth";
import { avatarUrl } from "@/lib/photos";

export const metadata: Metadata = { title: "Profile" };

/** Admin profile: profile picture and account details (admins change name and password through Supabase). */
export default async function AdminProfilePage() {
  const user = await requireRole("admin");

  return (
    <div className="max-w-2xl">
      <PageHeader icon={UserCircleIcon} title="Profile" description="Your administrator account." />
      <div className="space-y-6">
        <section className="surface p-6">
          <h2 className="mb-5 text-lg font-semibold">Profile picture</h2>
          <AvatarUploader userId={user.id} name={user.fullName} src={avatarUrl(user.avatarPath)} />
        </section>
        <section className="surface p-6">
          <h2 className="mb-4 text-lg font-semibold">Account</h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-muted-foreground">Name</dt>
              <dd className="font-medium">{user.fullName}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Email</dt>
              <dd className="font-medium break-all">{user.email}</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
