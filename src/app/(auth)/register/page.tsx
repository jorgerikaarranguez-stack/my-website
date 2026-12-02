import type { Metadata } from "next";

import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = { title: "Create a landlord account" };

export default function RegisterPage() {
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">List your boarding house</h1>
        <p className="text-muted-foreground">
          Create a free landlord account. Renters don&apos;t need an account to browse.
        </p>
      </header>
      <RegisterForm />
    </div>
  );
}
