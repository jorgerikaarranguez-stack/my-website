"use client";

import { SignOutIcon, SpinnerIcon } from "@phosphor-icons/react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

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
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { today } from "@/lib/dates";
import { moveOutOccupantAction } from "@/server/actions/records";

export function MoveOutDialog({ occupantId, name, moveInDate }: { occupantId: string; name: string; moveInDate: string }) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(today());
  const [isPending, startTransition] = useTransition();

  const submit = () =>
    startTransition(async () => {
      const result = await moveOutOccupantAction(occupantId, date);
      if (result.ok) {
        toast.success(`${name} moved out. The room's availability was updated.`);
        setOpen(false);
      } else toast.error(result.error);
    });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" aria-label={`Move out ${name}`}>
          <SignOutIcon /> <span className="hidden md:inline">Move out</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Record move-out</DialogTitle>
          <DialogDescription>
            {name} will be moved to past occupants. Their payment history is kept.
          </DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel htmlFor="move-out-date">Move-out date</FieldLabel>
          <Input id="move-out-date" type="date" min={moveInDate} value={date} onChange={(e) => setDate(e.target.value)} className="h-10" />
        </Field>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={isPending || !date}>
            {isPending && <SpinnerIcon className="animate-spin" />}
            Record move-out
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
