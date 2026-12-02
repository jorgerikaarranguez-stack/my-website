"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircleIcon, PaperPlaneTiltIcon, SpinnerIcon } from "@phosphor-icons/react";
import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { HoneypotField } from "@/components/public/honeypot-field";
import { FormAlert } from "@/components/shared/form-alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { inquirySchema, type InquiryInput } from "@/lib/validations/contact";
import { sendInquiryAction } from "@/server/actions/contact";

type InquiryFormProps = {
  propertyId: string;
  propertyName: string;
  rooms: { id: string; name: string }[];
};

const NO_PREFERENCE = "none";

export function InquiryForm({ propertyId, propertyName, rooms }: InquiryFormProps) {
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const form = useForm<InquiryInput>({
    resolver: zodResolver(inquirySchema),
    defaultValues: { propertyId, roomId: "", fullName: "", email: "", phone: "", message: "", website: "" },
  });
  const { errors } = form.formState;
  const roomId = useWatch({ control: form.control, name: "roomId" });

  const onSubmit = (values: InquiryInput) => {
    setServerError(null);
    startTransition(async () => {
      const result = await sendInquiryAction(values);
      if (result.ok) {
        setSent(true);
        toast.success("Message sent to the landlord.");
      } else {
        setServerError(result.error);
      }
    });
  };

  if (sent) {
    return (
      <div className="rounded-lg bg-success-muted p-5 text-center" role="status">
        <CheckCircleIcon weight="fill" className="mx-auto size-8 text-success" />
        <p className="mt-2 font-semibold">Message sent</p>
        <p className="mt-1 text-sm text-muted-foreground">
          The landlord of {propertyName} will reply using the contact details you left.
        </p>
        <Button variant="link" className="mt-2" onClick={() => { form.reset(); setSent(false); }}>
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="relative space-y-5">
      <FormAlert message={serverError} />
      <HoneypotField registration={form.register("website")} />

      <FieldGroup className="gap-4">
        <Field data-invalid={!!errors.fullName}>
          <FieldLabel htmlFor="inq-name">Your name</FieldLabel>
          <Input id="inq-name" autoComplete="name" className="h-10" aria-invalid={!!errors.fullName} {...form.register("fullName")} />
          <FieldError errors={[errors.fullName]} />
        </Field>

        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="inq-email">Email</FieldLabel>
          <Input id="inq-email" type="email" autoComplete="email" className="h-10" aria-invalid={!!errors.email} {...form.register("email")} />
          <FieldError errors={[errors.email]} />
        </Field>

        <Field data-invalid={!!errors.phone}>
          <FieldLabel htmlFor="inq-phone">Mobile number</FieldLabel>
          <Input id="inq-phone" type="tel" inputMode="tel" placeholder="09171234567" autoComplete="tel" className="h-10" aria-invalid={!!errors.phone} {...form.register("phone")} />
          <FieldDescription>Leave an email, a mobile number, or both.</FieldDescription>
          <FieldError errors={[errors.phone]} />
        </Field>

        {rooms.length > 0 && (
          <Field>
            <FieldLabel htmlFor="inq-room">
              Room <span className="font-normal text-muted-foreground">(optional)</span>
            </FieldLabel>
            <Select
              value={roomId || NO_PREFERENCE}
              onValueChange={(v) => form.setValue("roomId", v === NO_PREFERENCE ? "" : v)}
            >
              <SelectTrigger id="inq-room" className="h-10! w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_PREFERENCE}>No preference</SelectItem>
                {rooms.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}

        <Field data-invalid={!!errors.message}>
          <FieldLabel htmlFor="inq-message">Message</FieldLabel>
          <Textarea
            id="inq-message"
            rows={4}
            placeholder="Hi! Is there a slot available next month?"
            aria-invalid={!!errors.message}
            {...form.register("message")}
          />
          <FieldError errors={[errors.message]} />
        </Field>
      </FieldGroup>

      <Button type="submit" className="h-11 w-full" disabled={isPending}>
        {isPending ? <SpinnerIcon className="animate-spin" /> : <PaperPlaneTiltIcon />}
        {isPending ? "Sending…" : "Send inquiry"}
      </Button>
    </form>
  );
}
