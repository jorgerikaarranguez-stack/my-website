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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { roomSchema, type RoomInput } from "@/lib/validations/landlord";
import { createRoomAction, createRoomsAction, updateRoomAction } from "@/server/actions/rooms";

type RoomDialogProps = {
  trigger: React.ReactNode;
  propertyId: string;
  roomTypes: { id: number; label: string; code?: string }[];
  room?: { id: string; values: RoomInput; activeOccupants?: number };
};

const EMPTY: RoomInput = {
  name: "",
  roomTypeId: "",
  pricingType: "per_room",
  monthlyPrice: "",
  capacity: 1,
  status: "available",
  description: "",
};

/**
 * Plain explanation of each room type, and how rent is usually charged for it.
 * Picking a type sets that rent choice for you; you can still change it.
 */
const ROOM_TYPE_HELP: Record<string, { help: string; pricing: "per_room" | "per_bed" }> = {
  single: { help: "A private room for one person.", pricing: "per_room" },
  shared: { help: "One room for 2 to 4 people who rent it together, like friends or siblings.", pricing: "per_room" },
  bedspace: { help: "One bed in a room shared with other boarders. Each person pays for their own bed.", pricing: "per_bed" },
  studio: { help: "A room with its own bathroom and small kitchen, like a tiny apartment.", pricing: "per_room" },
};

/** Add or edit a room in a dialog. */
export function RoomDialog({ trigger, propertyId, roomTypes, room }: RoomDialogProps) {
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // "Full" is automatic, so an edit form only shows Open or Not available.
  const initial: RoomInput = room
    ? { ...room.values, status: room.values.status === "unavailable" ? "unavailable" : "available" }
    : EMPTY;
  const form = useForm<RoomInput, unknown, z.output<typeof roomSchema>>({
    resolver: zodResolver(roomSchema),
    defaultValues: initial,
  });
  const { errors } = form.formState;
  const typeId = useWatch({ control: form.control, name: "roomTypeId" });
  const typeCode = roomTypes.find((t) => String(t.id) === String(typeId))?.code;
  const typeHelp = typeCode ? ROOM_TYPE_HELP[typeCode] : undefined;

  // "Add several rooms at once": names are the start text plus each number (Room 1 … Room 10).
  const [several, setSeveral] = useState(false);
  const [prefix, setPrefix] = useState("Room");
  const [from, setFrom] = useState("1");
  const [to, setTo] = useState("5");
  const fromN = Number(from);
  const toN = Number(to);
  const rangeError =
    !Number.isInteger(fromN) || !Number.isInteger(toN) || fromN < 0 || toN < 0
      ? "Use whole numbers."
      : toN < fromN
        ? "The last number must be the same as or bigger than the first."
        : toN - fromN + 1 > 30
          ? "Add at most 30 rooms at a time."
          : null;
  const names = rangeError
    ? []
    : Array.from({ length: toN - fromN + 1 }, (_, i) => `${prefix.trim()} ${fromN + i}`.trim());

  const toggleSeveral = (on: boolean) => {
    setSeveral(on);
    // The single-name field is hidden in this mode; keep it valid so the rest of the form still checks normally.
    form.setValue("name", on ? names[0] || "Room" : "");
    form.clearErrors("name");
  };

  const onSubmit = (values: z.output<typeof roomSchema>) => {
    setServerError(null);
    if (several && rangeError) return setServerError(rangeError);
    startTransition(async () => {
      if (!room && several) {
        const result = await createRoomsAction(propertyId, values, names);
        if (!result.ok) return setServerError(result.error);
        const { added = 0, skipped = [] } = result.data ?? {};
        toast.success(
          `${added} ${added === 1 ? "room" : "rooms"} added.` +
            (skipped.length ? ` Skipped ${skipped.join(", ")} (already there).` : ""),
        );
      } else {
        const result = room ? await updateRoomAction(room.id, values) : await createRoomAction(propertyId, values);
        if (!result.ok) return setServerError(result.error);
        toast.success(room ? "Room updated." : "Room added.");
      }
      setOpen(false);
      if (!room) {
        form.reset(EMPTY);
        setSeveral(false);
      }
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (v) {
          form.reset(initial);
          setServerError(null);
          setSeveral(false);
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{room ? "Edit room" : several ? "Add several rooms" : "Add a room"}</DialogTitle>
          <DialogDescription>Room changes appear on your public listing immediately.</DialogDescription>
        </DialogHeader>

        <form id="room-form" onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
          <FormAlert message={serverError} />
          <FieldGroup className="gap-4">
            {!room && (
              <Field orientation="horizontal" className="rounded-2xl bg-muted/60 p-3">
                <Checkbox id="r-several" checked={several} onCheckedChange={(v) => toggleSeveral(v === true)} />
                <FieldLabel htmlFor="r-several" className="font-normal">
                  Add several rooms at once (same type, price and capacity)
                </FieldLabel>
              </Field>
            )}
            {several && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-4">
                  <Field data-invalid={!!rangeError}>
                    <FieldLabel htmlFor="r-from">From number</FieldLabel>
                    <Input id="r-from" type="number" inputMode="numeric" min={0} value={from} onChange={(e) => setFrom(e.target.value)} />
                  </Field>
                  <Field data-invalid={!!rangeError}>
                    <FieldLabel htmlFor="r-to">To number</FieldLabel>
                    <Input id="r-to" type="number" inputMode="numeric" min={0} value={to} onChange={(e) => setTo(e.target.value)} />
                  </Field>
                </div>
                <p className={rangeError ? "text-sm font-medium text-destructive" : "text-sm text-muted-foreground"} aria-live="polite">
                  {rangeError ??
                    `${names.length} ${names.length === 1 ? "room" : "rooms"}: ${names.length > 3 ? `${names[0]}, ${names[1]} … ${names.at(-1)}` : names.join(", ")}. Names already used are skipped.`}
                </p>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              {several ? (
                <Field>
                  <FieldLabel htmlFor="r-prefix">Name starts with</FieldLabel>
                  <Input id="r-prefix" value={prefix} maxLength={50} onChange={(e) => setPrefix(e.target.value)} placeholder="Room" />
                </Field>
              ) : (
                <Field data-invalid={!!errors.name}>
                  <FieldLabel htmlFor="r-name">Room name or number</FieldLabel>
                  <Input id="r-name" placeholder="Room 1" aria-invalid={!!errors.name} {...form.register("name")} />
                  <FieldError errors={[errors.name]} />
                </Field>
              )}
              <Field data-invalid={!!errors.roomTypeId}>
                <FieldLabel htmlFor="r-type">Room type</FieldLabel>
                <Controller
                  control={form.control}
                  name="roomTypeId"
                  render={({ field }) => (
                    <Select
                      value={field.value ? String(field.value) : ""}
                      onValueChange={(value) => {
                        field.onChange(value);
                        const code = roomTypes.find((t) => String(t.id) === value)?.code;
                        const pricing = code ? ROOM_TYPE_HELP[code]?.pricing : undefined;
                        if (pricing) form.setValue("pricingType", pricing);
                      }}
                    >
                      <SelectTrigger id="r-type" className="w-full" aria-invalid={!!errors.roomTypeId}>
                        <SelectValue placeholder="Choose" />
                      </SelectTrigger>
                      <SelectContent>
                        {roomTypes.map((t) => (
                          <SelectItem key={t.id} value={String(t.id)}>
                            {t.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError errors={[errors.roomTypeId]} />
              </Field>
            </div>
            {typeHelp && <FieldDescription className="-mt-1">{typeHelp.help}</FieldDescription>}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errors.monthlyPrice}>
                <FieldLabel htmlFor="r-price">Monthly price (₱)</FieldLabel>
                <Input id="r-price" type="number" inputMode="decimal" min={1} step="0.01" aria-invalid={!!errors.monthlyPrice} {...form.register("monthlyPrice")} />
                <FieldError errors={[errors.monthlyPrice]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="r-pricing">How rent is charged</FieldLabel>
                <Controller
                  control={form.control}
                  name="pricingType"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="r-pricing" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="per_room">Whole room (one rent for the room)</SelectItem>
                        <SelectItem value="per_bed">Per person (each boarder pays)</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errors.capacity}>
                <FieldLabel htmlFor="r-capacity">How many people can stay</FieldLabel>
                <Input id="r-capacity" type="number" inputMode="numeric" min={1} max={20} aria-invalid={!!errors.capacity} {...form.register("capacity")} />
                <FieldError errors={[errors.capacity]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="r-status">Availability</FieldLabel>
                <Controller
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="r-status" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="available">Open for occupants</SelectItem>
                        <SelectItem value="unavailable">Not available (e.g. repairs)</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
            </div>
            <FieldDescription className="-mt-1">
              You don&apos;t need to mark a room as full. It shows as full automatically when every bed is taken
              (or, for a whole-room rental, once someone lives there), and opens again when someone moves out.
              {room?.activeOccupants !== undefined && (
                <span className="mt-1 block font-medium text-foreground">
                  Living here now: {room.activeOccupants} of {String(room.values.capacity)}{" "}
                  {room.values.pricingType === "per_bed" ? "beds filled" : "people max"}.
                </span>
              )}
            </FieldDescription>

            <Field data-invalid={!!errors.description}>
              <FieldLabel htmlFor="r-description">
                Description <span className="font-normal text-muted-foreground">(optional)</span>
              </FieldLabel>
              <Textarea id="r-description" rows={3} {...form.register("description")} />
              <FieldError errors={[errors.description]} />
            </Field>
          </FieldGroup>
        </form>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" form="room-form" disabled={isPending}>
            {isPending && <SpinnerIcon className="animate-spin" />}
            {room ? "Save room" : several ? `Add ${names.length || ""} rooms`.replace("  ", " ") : "Add room"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
