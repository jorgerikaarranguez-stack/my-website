import type { Metadata } from "next";
import { Suspense } from "react";

import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { FormAlert } from "@/components/shared/form-alert";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage({ searchParams }: PageProps<"/forgot-password">) {
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Forgot your password?</h1>
        <p className="text-muted-foreground">Enter your account email and we&apos;ll send you a link to set a new one.</p>
      </header>
      {/* ?expired=1 is only known at request time. */}
      <Suspense fallback={null}>
        <ExpiredNotice searchParams={searchParams} />
      </Suspense>
      <ForgotPasswordForm />
    </div>
  );
}

async function ExpiredNotice({ searchParams }: { searchParams: PageProps<"/forgot-password">["searchParams"] }) {
  const { expired } = await searchParams;
  if (!expired) return null;
  return <FormAlert message="That reset link has expired or was already used. Ask for a new one below." />;
}
