"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { SpinnerIcon } from "@phosphor-icons/react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import { FormAlert } from "@/components/shared/form-alert";
import { PasswordInput } from "@/components/shared/password-input";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  passwordChangeSchema,
  profileSchema,
  type PasswordChangeInput,
  type ProfileInput,
} from "@/lib/validations/landlord";
import { changePasswordAction, updateProfileAction } from "@/server/actions/profile";

export function ProfileForm({ email, values }: { email: string; values: ProfileInput }) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const form = useForm<ProfileInput, unknown, z.output<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: values,
  });
  const { errors, isDirty } = form.formState;

  const onSubmit = (v: z.output<typeof profileSchema>) => {
    setServerError(null);
    startTransition(async () => {
      const result = await updateProfileAction(v);
      if (!result.ok) return setServerError(result.error);
      form.reset(v as ProfileInput);
      toast.success("Profile updated.");
    });
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-5">
      <FormAlert message={serverError} />
      <FieldGroup className="gap-5">
        <Field>
          <FieldLabel htmlFor="pr-email">Email</FieldLabel>
          <Input id="pr-email" value={email} disabled readOnly className="h-10" />
          <FieldDescription>Your login email. It is never shown on your listings.</FieldDescription>
        </Field>
        <Field data-invalid={!!errors.fullName}>
          <FieldLabel htmlFor="pr-name">Full name</FieldLabel>
          <Input id="pr-name" autoComplete="name" className="h-10" aria-invalid={!!errors.fullName} {...form.register("fullName")} />
          <FieldError errors={[errors.fullName]} />
        </Field>
        <Field data-invalid={!!errors.phone}>
          <FieldLabel htmlFor="pr-phone">Mobile number</FieldLabel>
          <Input id="pr-phone" type="tel" placeholder="09171234567" className="h-10" aria-invalid={!!errors.phone} {...form.register("phone")} />
          <FieldDescription>Private — only the administrator can see it. Set public contact details on each listing.</FieldDescription>
          <FieldError errors={[errors.phone]} />
        </Field>
      </FieldGroup>
      <Button type="submit" className="h-10" disabled={isPending || !isDirty}>
        {isPending && <SpinnerIcon className="animate-spin" />}
        Save profile
      </Button>
    </form>
  );
}

const EMPTY_PASSWORDS: PasswordChangeInput = { currentPassword: "", newPassword: "", confirmPassword: "" };

export function PasswordForm() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const form = useForm<PasswordChangeInput>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: EMPTY_PASSWORDS,
  });
  const { errors } = form.formState;

  const onSubmit = (v: PasswordChangeInput) => {
    setServerError(null);
    startTransition(async () => {
      const result = await changePasswordAction(v);
      if (!result.ok) return setServerError(result.error);
      form.reset(EMPTY_PASSWORDS);
      toast.success("Password changed.");
    });
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-5">
      <FormAlert message={serverError} />
      <FieldGroup className="gap-5">
        <Field data-invalid={!!errors.currentPassword}>
          <FieldLabel htmlFor="pw-current">Current password</FieldLabel>
          <PasswordInput id="pw-current" autoComplete="current-password" className="h-10" aria-invalid={!!errors.currentPassword} {...form.register("currentPassword")} />
          <FieldError errors={[errors.currentPassword]} />
        </Field>
        <Field data-invalid={!!errors.newPassword}>
          <FieldLabel htmlFor="pw-new">New password</FieldLabel>
          <PasswordInput id="pw-new" autoComplete="new-password" className="h-10" aria-invalid={!!errors.newPassword} {...form.register("newPassword")} />
          <FieldDescription>At least 8 characters, with a letter and a number.</FieldDescription>
          <FieldError errors={[errors.newPassword]} />
        </Field>
        <Field data-invalid={!!errors.confirmPassword}>
          <FieldLabel htmlFor="pw-confirm">Confirm new password</FieldLabel>
          <PasswordInput id="pw-confirm" autoComplete="new-password" className="h-10" aria-invalid={!!errors.confirmPassword} {...form.register("confirmPassword")} />
          <FieldError errors={[errors.confirmPassword]} />
        </Field>
      </FieldGroup>
      <Button type="submit" variant="outline" className="h-10" disabled={isPending}>
        {isPending && <SpinnerIcon className="animate-spin" />}
        Change password
      </Button>
    </form>
  );
}
