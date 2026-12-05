"use client";

import { ArrowsLeftRightIcon, SpinnerIcon } from "@phosphor-icons/react";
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
import { Field, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { OccupantInput } from "@/lib/validations/landlord";
import { saveOccupantAction } from "@/server/actions/records";

/**
 * Moves a person to another room in one step. Their record (and payment
 * history) stays the same; only the room changes. Only open rooms are offered,
 * and the database still checks that the new room has space.
 */
export function MoveRoomDialog({
  occupant,
  name,
  roomOptions,
}: {
  occupant: { id: string; values: OccupantInput };
  name: string;
  roomOptions: { id: string; label: string; status: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [roomId, setRoomId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const choices = roomOptions.filter((r) => r.id !== occupant.values.roomId && r.status === "available");

  const submit = () => {
    if (!roomId) return setError("Choose the new room.");
    setError(null);
    startTransition(async () => {
      const result = await saveOccupantAction(occupant.id, { ...occupant.values, roomId });
      if (!result.ok) return setError(result.error);
      toast.success(`${name} moved.`);
      setOpen(false);
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (v) {
          setRoomId("");
          setError(null);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" aria-label={`Move ${name} to another room`}>
          <ArrowsLeftRightIcon /> <span className="hidden md:inline">Move</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Move {name}</DialogTitle>
          <DialogDescription>Their details and payment records stay the same. Only rooms with space are listed.</DialogDescription>
        </DialogHeader>
        <FormAlert message={error} />
        {choices.length ? (
          <Field>
            <FieldLabel htmlFor="move-room">New room</FieldLabel>
            <Select value={roomId} onValueChange={setRoomId}>
              <SelectTrigger id="move-room" className="w-full">
                <SelectValue placeholder="Choose a room" />
              </SelectTrigger>
              <SelectContent>
                {choices.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        ) : (
          <p className="text-muted-foreground">There is no other room with space right now.</p>
        )}
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={submit} disabled={isPending || !choices.length}>
            {isPending && <SpinnerIcon className="animate-spin" />}
            Move
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
