"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { SpinnerIcon } from "@phosphor-icons/react";
import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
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
import { today } from "@/lib/dates";
import { occupantSchema, type OccupantInput } from "@/lib/validations/landlord";
import { saveOccupantAction } from "@/server/actions/records";

type Props = {
  trigger: React.ReactNode;
  roomOptions: { id: string; label: string; status: string }[];
  occupant?: { id: string; values: OccupantInput };
  /** Pre-selects a room when adding (e.g. from that room's row). */
  defaultRoomId?: string;
};

export function OccupantDialog({ trigger, roomOptions, occupant, defaultRoomId }: Props) {
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const empty: OccupantInput = { roomId: defaultRoomId ?? "", fullName: "", contactPhone: "", moveInDate: today(), moveOutDate: "", rentDueDay: "", notes: "" };

  const form = useForm<OccupantInput, unknown, z.output<typeof occupantSchema>>({
    resolver: zodResolver(occupantSchema),
    defaultValues: occupant?.values ?? empty,
  });
  const { errors } = form.formState;

  const onSubmit = (values: z.output<typeof occupantSchema>) => {
    setServerError(null);
    startTransition(async () => {
      const result = await saveOccupantAction(occupant?.id ?? null, values);
      if (!result.ok) return setServerError(result.error);
      toast.success(occupant ? "Occupant updated." : "Occupant added. The room's availability was updated.");
      setOpen(false);
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (v) {
          form.reset(occupant?.values ?? empty);
          setServerError(null);
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{occupant ? "Edit occupant" : "Add an occupant"}</DialogTitle>
          <DialogDescription>Private record, never shown on your public listing.</DialogDescription>
        </DialogHeader>
        <form id="occupant-form" onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
          <FormAlert message={serverError} />
          <FieldGroup className="gap-4">
            <Field data-invalid={!!errors.roomId}>
              <FieldLabel htmlFor="o-room">Room</FieldLabel>
              <Controller
                control={form.control}
                name="roomId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="o-room" className="w-full" aria-invalid={!!errors.roomId}>
                      <SelectValue placeholder="Choose a room" />
                    </SelectTrigger>
                    <SelectContent>
                      {roomOptions.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.label}
                          {r.status === "occupied" ? " (full)" : r.status === "unavailable" ? " (not available)" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError errors={[errors.roomId]} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errors.fullName}>
                <FieldLabel htmlFor="o-name">Full name</FieldLabel>
                <Input id="o-name" aria-invalid={!!errors.fullName} {...form.register("fullName")} />
                <FieldError errors={[errors.fullName]} />
              </Field>
              <Field data-invalid={!!errors.contactPhone}>
                <FieldLabel htmlFor="o-phone">
                  Mobile <span className="font-normal text-muted-foreground">(optional)</span>
                </FieldLabel>
                <Input id="o-phone" type="tel" placeholder="09171234567" aria-invalid={!!errors.contactPhone} {...form.register("contactPhone")} />
                <FieldError errors={[errors.contactPhone]} />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errors.moveInDate}>
                <FieldLabel htmlFor="o-in">Move-in date</FieldLabel>
                <Input id="o-in" type="date" aria-invalid={!!errors.moveInDate} {...form.register("moveInDate")} />
                <FieldError errors={[errors.moveInDate]} />
              </Field>
              {occupant && (
                <Field data-invalid={!!errors.moveOutDate}>
                  <FieldLabel htmlFor="o-out">
                    Move-out date <span className="font-normal text-muted-foreground">(optional)</span>
                  </FieldLabel>
                  <Input id="o-out" type="date" aria-invalid={!!errors.moveOutDate} {...form.register("moveOutDate")} />
                  <FieldError errors={[errors.moveOutDate]} />
                </Field>
              )}
            </div>
            <Field data-invalid={!!errors.rentDueDay} className="sm:max-w-[calc(50%-0.5rem)]">
              <FieldLabel htmlFor="o-due">
                Rent due every month on day <span className="font-normal text-muted-foreground">(optional)</span>
              </FieldLabel>
              <Input
                id="o-due"
                type="number"
                inputMode="numeric"
                min={1}
                max={28}
                placeholder="e.g. 5"
                aria-describedby="o-due-help"
                aria-invalid={!!errors.rentDueDay}
                {...form.register("rentDueDay")}
              />
              <p id="o-due-help" className="text-sm text-muted-foreground">
                1 to 28. Leave empty to use the move-in day.
              </p>
              <FieldError errors={[errors.rentDueDay]} />
            </Field>
            <Field data-invalid={!!errors.notes}>
              <FieldLabel htmlFor="o-notes">
                Notes <span className="font-normal text-muted-foreground">(optional)</span>
              </FieldLabel>
              <Textarea id="o-notes" rows={2} {...form.register("notes")} />
              <FieldError errors={[errors.notes]} />
            </Field>
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" form="occupant-form" disabled={isPending}>
            {isPending && <SpinnerIcon className="animate-spin" />}
            {occupant ? "Save" : "Add occupant"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
