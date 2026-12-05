import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Set a new password" };

export default function ResetPasswordPage() {
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Set a new password</h1>
        <p className="text-muted-foreground">Choose a new password for your Abodee account.</p>
      </header>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <ResetBody />
      </Suspense>
    </div>
  );
}

/** Only someone who opened a reset link (or is logged in) can set a new password. */
async function ResetBody() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="space-y-4">
        <p className="rounded-3xl bg-muted p-5">
          Open this page from the link in your password reset email. If the link has expired, ask for a new one.
        </p>
        <Button asChild className="w-full">
          <Link href="/forgot-password">Send me a new link</Link>
        </Button>
      </div>
    );
  }
  return (
    <>
      <p className="text-sm text-muted-foreground">
        Account: <span className="font-medium text-foreground">{user.email}</span>
      </p>
      <ResetPasswordForm />
    </>
  );
}
