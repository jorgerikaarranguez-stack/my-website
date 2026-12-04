import { UserCircleIcon } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";

import { PasswordForm, ProfileForm } from "@/components/dashboard/profile-forms";
import { AvatarUploader } from "@/components/shared/avatar-uploader";
import { PageHeader } from "@/components/shared/page-header";
import { requireRole } from "@/lib/auth";
import { avatarUrl } from "@/lib/photos";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireRole("landlord");

  return (
    <div className="max-w-2xl">
      <PageHeader icon={UserCircleIcon} title="Profile" description="Your account details." />
      <div className="space-y-6">
        <section className="surface p-6">
          <h2 className="mb-5 text-lg font-semibold">Profile picture</h2>
          <AvatarUploader userId={user.id} name={user.fullName} src={avatarUrl(user.avatarPath)} />
        </section>
        <section className="surface p-6">
          <h2 className="mb-5 text-lg font-semibold">Personal information</h2>
          <ProfileForm email={user.email} values={{ fullName: user.fullName, phone: user.phone ?? "" }} />
        </section>
        <section className="surface p-6">
          <h2 className="mb-5 text-lg font-semibold">Change password</h2>
          <PasswordForm />
        </section>
      </div>
    </div>
  );
}
