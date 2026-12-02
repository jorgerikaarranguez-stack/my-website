"use client";

import { SpinnerIcon } from "@phosphor-icons/react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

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
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import type { ActionResult } from "@/server/action-utils";

type ReasonDialogProps = {
  trigger: React.ReactNode;
  title: string;
  description: string;
  label: string;
  hint?: string;
  confirmLabel: string;
  successMessage: string;
  /** Receives the typed reason. */
  action: (reason: string) => Promise<ActionResult<unknown>>;
  required?: boolean;
  destructive?: boolean;
};

/** Moderation dialog that asks for a reason (e.g. reject or suspend a listing). */
export function ReasonDialog({
  trigger,
  title,
  description,
  label,
  hint,
  confirmLabel,
  successMessage,
  action,
  required = true,
  destructive,
}: ReasonDialogProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const submit = () => {
    if (required && reason.trim().length < 5) {
      setError("Write a short reason (at least 5 characters).");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await action(reason.trim());
      if (result.ok) {
        toast.success(successMessage);
        setOpen(false);
        setReason("");
      } else setError(result.error);
    });
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setError(null); }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <FormAlert message={error} />
        <Field>
          <FieldLabel htmlFor="reason-text">{label}</FieldLabel>
          <Textarea id="reason-text" rows={4} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} />
          {hint && <FieldDescription>{hint}</FieldDescription>}
        </Field>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={isPending}
            className={destructive ? "bg-destructive text-white hover:bg-destructive/90" : undefined}
          >
            {isPending && <SpinnerIcon className="animate-spin" />}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
