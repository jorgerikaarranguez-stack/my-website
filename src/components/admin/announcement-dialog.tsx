"use client";

import { SpinnerIcon } from "@phosphor-icons/react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { FormAlert } from "@/components/shared/form-alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { saveAnnouncementAction } from "@/server/actions/admin";

type Values = { title: string; body: string; isPublished: boolean };
const EMPTY: Values = { title: "", body: "", isPublished: false };

export function AnnouncementDialog({ trigger, announcement }: { trigger: React.ReactNode; announcement?: { id: string; values: Values } }) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Values>(announcement?.values ?? EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (values.title.trim().length < 3) return setError("Use at least 3 characters for the title.");
    if (!values.body.trim()) return setError("Write the announcement.");
    setError(null);
    startTransition(async () => {
      const result = await saveAnnouncementAction(announcement?.id ?? null, values);
      if (!result.ok) return setError(result.error);
      toast.success(values.isPublished ? "Announcement published to landlords." : "Announcement saved as a draft.");
      setOpen(false);
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (v) {
          setValues(announcement?.values ?? EMPTY);
          setError(null);
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{announcement ? "Edit announcement" : "New announcement"}</DialogTitle>
          <DialogDescription>Published announcements appear on every landlord&apos;s dashboard.</DialogDescription>
        </DialogHeader>
        <form id="announcement-form" onSubmit={submit} className="space-y-4">
          <FormAlert message={error} />
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="an-title">Title</FieldLabel>
              <Input id="an-title" value={values.title} maxLength={150} className="h-10" onChange={(e) => setValues({ ...values, title: e.target.value })} />
            </Field>
            <Field>
              <FieldLabel htmlFor="an-body">Message</FieldLabel>
              <Textarea id="an-body" rows={5} value={values.body} maxLength={5000} onChange={(e) => setValues({ ...values, body: e.target.value })} />
            </Field>
            <Field orientation="horizontal">
              <Checkbox id="an-published" checked={values.isPublished} onCheckedChange={(v) => setValues({ ...values, isPublished: v === true })} />
              <FieldLabel htmlFor="an-published" className="font-normal">Publish now (visible to landlords)</FieldLabel>
            </Field>
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          <Button type="submit" form="announcement-form" disabled={isPending}>
            {isPending && <SpinnerIcon className="animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
