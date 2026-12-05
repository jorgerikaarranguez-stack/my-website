"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { SpinnerIcon } from "@phosphor-icons/react";
import { useState, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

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
import { currentMonthRange, today } from "@/lib/dates";
import { PAYMENT_KIND_LABELS, PAYMENT_KINDS, paymentSchema, type PaymentInput } from "@/lib/validations/landlord";
import { savePaymentAction } from "@/server/actions/records";

type OccupantChoice = { id: string; label: string; rent?: number; current?: boolean };

type Props = {
  trigger: React.ReactNode;
  occupantOptions: OccupantChoice[];
  payment?: { id: string; values: PaymentInput };
  /** Starting values for a new record, e.g. the occupant and amount when opened from their row. */
  defaults?: Partial<PaymentInput>;
};

export function PaymentDialog({ trigger, occupantOptions, payment, defaults }: Props) {
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const month = currentMonthRange();
  const empty: PaymentInput = {
    occupantId: "",
    kind: "rent",
    amount: "",
    periodStart: month.start,
    periodEnd: month.end,
    status: "pending",
    paymentDate: "",
    notes: "",
    ...defaults,
  };
  // Only people living here now; a moved-out person appears only on their own old record.
  const choices = occupantOptions.filter((o) => o.current !== false || o.id === payment?.values.occupantId);

  const form = useForm<PaymentInput, unknown, z.output<typeof paymentSchema>>({
    resolver: zodResolver(paymentSchema),
    defaultValues: payment?.values ?? empty,
  });
  const { errors } = form.formState;
  const status = useWatch({ control: form.control, name: "status" });

  const onSubmit = (values: z.output<typeof paymentSchema>) => {
    setServerError(null);
    startTransition(async () => {
      const result = await savePaymentAction(payment?.id ?? null, values);
      if (!result.ok) return setServerError(result.error);
      toast.success(payment ? "Payment record updated." : "Payment recorded.");
      setOpen(false);
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (v) {
          form.reset(payment?.values ?? empty);
          setServerError(null);
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{payment ? "Edit payment record" : "Record a payment"}</DialogTitle>
          <DialogDescription>For your own bookkeeping. Abodee does not process payments.</DialogDescription>
        </DialogHeader>
        <form id="payment-form" onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
          <FormAlert message={serverError} />
          <FieldGroup className="gap-4">
            <Field data-invalid={!!errors.occupantId}>
              <FieldLabel htmlFor="pay-occupant">Occupant</FieldLabel>
              <Controller
                control={form.control}
                name="occupantId"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(value) => {
                      field.onChange(value);
                      // Fill in their usual rent (still editable) when the amount is empty.
                      const rent = occupantOptions.find((o) => o.id === value)?.rent;
                      if (rent && !form.getValues("amount")) form.setValue("amount", String(rent));
                    }}
                  >
                    <SelectTrigger id="pay-occupant" className="w-full" aria-invalid={!!errors.occupantId}>
                      <SelectValue placeholder="Who is this payment for?" />
                    </SelectTrigger>
                    <SelectContent>
                      {choices.map((o) => (
                        <SelectItem key={o.id} value={o.id}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError errors={[errors.occupantId]} />
            </Field>

            <Field>
              <FieldLabel htmlFor="pay-kind">What is this for?</FieldLabel>
              <Controller
                control={form.control}
                name="kind"
                render={({ field }) => (
                  <Select value={field.value ?? "rent"} onValueChange={field.onChange}>
                    <SelectTrigger id="pay-kind" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PAYMENT_KINDS.map((k) => (
                        <SelectItem key={k} value={k}>
                          {PAYMENT_KIND_LABELS[k]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errors.amount}>
                <FieldLabel htmlFor="pay-amount">Amount (₱)</FieldLabel>
                <Input id="pay-amount" type="number" inputMode="decimal" min={1} step="0.01" aria-invalid={!!errors.amount} {...form.register("amount")} />
                <FieldError errors={[errors.amount]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="pay-status">Status</FieldLabel>
                <Controller
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(value) => {
                        field.onChange(value);
                        if (value === "paid" && !form.getValues("paymentDate")) form.setValue("paymentDate", today());
                      }}
                    >
                      <SelectTrigger id="pay-status" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="paid">Paid</SelectItem>
                        <SelectItem value="overdue">Overdue</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errors.periodStart}>
                <FieldLabel htmlFor="pay-start">Period from</FieldLabel>
                <Input id="pay-start" type="date" aria-invalid={!!errors.periodStart} {...form.register("periodStart")} />
                <FieldError errors={[errors.periodStart]} />
              </Field>
              <Field data-invalid={!!errors.periodEnd}>
                <FieldLabel htmlFor="pay-end">Period to</FieldLabel>
                <Input id="pay-end" type="date" aria-invalid={!!errors.periodEnd} {...form.register("periodEnd")} />
                <FieldError errors={[errors.periodEnd]} />
              </Field>
            </div>

            {status === "paid" && (
              <Field data-invalid={!!errors.paymentDate}>
                <FieldLabel htmlFor="pay-date">Date paid</FieldLabel>
                <Input id="pay-date" type="date" aria-invalid={!!errors.paymentDate} {...form.register("paymentDate")} />
                <FieldError errors={[errors.paymentDate]} />
              </Field>
            )}

            <Field data-invalid={!!errors.notes}>
              <FieldLabel htmlFor="pay-notes">
                Notes <span className="font-normal text-muted-foreground">(optional)</span>
              </FieldLabel>
              <Textarea id="pay-notes" rows={2} placeholder="e.g. GCash reference, partial payment" {...form.register("notes")} />
              <FieldError errors={[errors.notes]} />
            </Field>
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" form="payment-form" disabled={isPending}>
            {isPending && <SpinnerIcon className="animate-spin" />}
            {payment ? "Save" : "Record payment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
