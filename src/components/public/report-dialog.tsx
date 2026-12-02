"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FlagIcon, SpinnerIcon } from "@phosphor-icons/react";
import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { HoneypotField } from "@/components/public/honeypot-field";
import { FormAlert } from "@/components/shared/form-alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { REPORT_REASONS, reportSchema, type ReportInput, type ReportReason } from "@/lib/validations/contact";
import { sendReportAction } from "@/server/actions/contact";

export function ReportDialog({ propertyId }: { propertyId: string }) {
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const form = useForm<ReportInput>({
    resolver: zodResolver(reportSchema),
    defaultValues: { propertyId, description: "", reporterEmail: "", website: "" },
  });
  const { errors } = form.formState;
  const reason = useWatch({ control: form.control, name: "reason" });

  const onSubmit = (values: ReportInput) => {
    setServerError(null);
    startTransition(async () => {
      const result = await sendReportAction(values);
      if (result.ok) {
        toast.success("Thanks — the Abodee team will review this listing.");
        form.reset();
        setOpen(false);
      } else {
        setServerError(result.error);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setServerError(null); }}>
      <DialogTrigger asChild>
        <Button variant="ghost" className="h-9 text-muted-foreground">
          <FlagIcon /> Report this listing
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Report this listing</DialogTitle>
          <DialogDescription>
            Tell the Abodee administrator what looks wrong. Reports are private; the landlord doesn&apos;t see who sent them.
          </DialogDescription>
        </DialogHeader>
        <form id="report-form" onSubmit={form.handleSubmit(onSubmit)} noValidate className="relative space-y-4">
          <FormAlert message={serverError} />
          <HoneypotField registration={form.register("website")} />
          <FieldGroup className="gap-4">
            <Field data-invalid={!!errors.reason}>
              <FieldLabel htmlFor="rep-reason">Reason</FieldLabel>
              <Select
                value={reason ?? ""}
                onValueChange={(v) => form.setValue("reason", v as ReportReason, { shouldValidate: true })}
              >
                <SelectTrigger id="rep-reason" className="h-10! w-full" aria-invalid={!!errors.reason}>
                  <SelectValue placeholder="Choose a reason" />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(REPORT_REASONS) as ReportReason[]).map((key) => (
                    <SelectItem key={key} value={key}>
                      {REPORT_REASONS[key]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError errors={[errors.reason]} />
            </Field>
            <Field data-invalid={!!errors.description}>
              <FieldLabel htmlFor="rep-description">What&apos;s wrong?</FieldLabel>
              <Textarea id="rep-description" rows={4} aria-invalid={!!errors.description} {...form.register("description")} />
              <FieldError errors={[errors.description]} />
            </Field>
            <Field data-invalid={!!errors.reporterEmail}>
              <FieldLabel htmlFor="rep-email">
                Your email <span className="font-normal text-muted-foreground">(optional)</span>
              </FieldLabel>
              <Input id="rep-email" type="email" className="h-10" aria-invalid={!!errors.reporterEmail} {...form.register("reporterEmail")} />
              <FieldError errors={[errors.reporterEmail]} />
            </Field>
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" form="report-form" disabled={isPending}>
            {isPending && <SpinnerIcon className="animate-spin" />}
            Send report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
