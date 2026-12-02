"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { SpinnerIcon, WarningIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import { FormAlert } from "@/components/shared/form-alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { siteConfig } from "@/lib/constants";
import { propertySchema, REVIEW_FIELDS, type PropertyInput } from "@/lib/validations/landlord";
import { createPropertyAction, updatePropertyAction } from "@/server/actions/properties";

type PropertyFormProps = {
  barangays: { id: number; name: string }[];
  amenities: { id: number; name: string }[];
  /** Present when editing an existing property. */
  property?: { id: string; status: string; values: PropertyInput };
};

const EMPTY: PropertyInput = {
  name: "",
  description: "",
  barangayId: "",
  streetAddress: "",
  houseRules: "",
  contactName: "",
  contactPhone: "",
  contactEmail: "",
  facebookUrl: "",
  amenityIds: [],
};

export function PropertyForm({ barangays, amenities, property }: PropertyFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingValues, setPendingValues] = useState<z.output<typeof propertySchema> | null>(null);
  const [isPending, startTransition] = useTransition();
  const isEdit = !!property;

  const form = useForm<PropertyInput, unknown, z.output<typeof propertySchema>>({
    resolver: zodResolver(propertySchema),
    defaultValues: property?.values ?? EMPTY,
  });
  const { errors, dirtyFields } = form.formState;

  const save = (values: z.output<typeof propertySchema>) => {
    setServerError(null);
    startTransition(async () => {
      if (isEdit) {
        const result = await updatePropertyAction(property.id, values);
        if (!result.ok) return setServerError(result.error);
        form.reset(values as PropertyInput);
        toast.success(result.data?.sentToReview ? "Saved — your listing was sent back for review." : "Changes saved.");
      } else {
        const result = await createPropertyAction(values);
        if (!result.ok) return setServerError(result.error);
        toast.success("Property created. Next, add its rooms.");
        router.push(`/dashboard/properties/${result.data!.id}/rooms`);
      }
    });
  };

  const onSubmit = (values: z.output<typeof propertySchema>) => {
    const reviewFieldChanged = REVIEW_FIELDS.some((f) => dirtyFields[f]);
    if (isEdit && property.status === "published" && reviewFieldChanged) {
      setPendingValues(values);
      setConfirmOpen(true);
      return;
    }
    save(values);
  };

  return (
    <>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-8">
        <FormAlert message={serverError} />

        <FieldSet>
          <FieldLegend>Basic information</FieldLegend>
          {isEdit && property.status === "published" && (
            <p className="flex items-start gap-2 rounded-md bg-warning-muted px-3 py-2 text-sm text-warning">
              <WarningIcon className="mt-0.5 shrink-0" />
              Changing the name, description, barangay, address, or house rules sends this live listing back for review.
            </p>
          )}
          <FieldGroup className="gap-5">
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="p-name">Property name</FieldLabel>
              <Input id="p-name" className="h-10" aria-invalid={!!errors.name} {...form.register("name")} />
              <FieldError errors={[errors.name]} />
            </Field>

            <Field data-invalid={!!errors.description}>
              <FieldLabel htmlFor="p-description">Description</FieldLabel>
              <Textarea id="p-description" rows={6} aria-invalid={!!errors.description} {...form.register("description")} />
              <FieldDescription>What makes the place good to live in? Who is it ideal for?</FieldDescription>
              <FieldError errors={[errors.description]} />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field data-invalid={!!errors.barangayId}>
                <FieldLabel htmlFor="p-barangay">Barangay</FieldLabel>
                <Controller
                  control={form.control}
                  name="barangayId"
                  render={({ field }) => (
                    <Select value={field.value ? String(field.value) : ""} onValueChange={field.onChange}>
                      <SelectTrigger id="p-barangay" className="h-10! w-full" aria-invalid={!!errors.barangayId}>
                        <SelectValue placeholder="Choose a barangay" />
                      </SelectTrigger>
                      <SelectContent>
                        {barangays.map((b) => (
                          <SelectItem key={b.id} value={String(b.id)}>
                            {b.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldDescription>
                  {siteConfig.city}, {siteConfig.province}
                </FieldDescription>
                <FieldError errors={[errors.barangayId]} />
              </Field>

              <Field data-invalid={!!errors.streetAddress}>
                <FieldLabel htmlFor="p-street">Street, purok, or landmark</FieldLabel>
                <Input id="p-street" className="h-10" aria-invalid={!!errors.streetAddress} {...form.register("streetAddress")} />
                <FieldError errors={[errors.streetAddress]} />
              </Field>
            </div>

            <Field data-invalid={!!errors.houseRules}>
              <FieldLabel htmlFor="p-rules">
                House rules <span className="font-normal text-muted-foreground">(optional)</span>
              </FieldLabel>
              <Textarea
                id="p-rules"
                rows={4}
                placeholder={"Gate closes at 10:00 PM.\nNo smoking inside."}
                aria-invalid={!!errors.houseRules}
                {...form.register("houseRules")}
              />
              <FieldDescription>One rule per line.</FieldDescription>
              <FieldError errors={[errors.houseRules]} />
            </Field>
          </FieldGroup>
        </FieldSet>

        <FieldSet>
          <FieldLegend>Amenities</FieldLegend>
          <Controller
            control={form.control}
            name="amenityIds"
            render={({ field }) => {
              const selected = new Set(field.value ?? []);
              return (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {amenities.map((a) => (
                    <Field key={a.id} orientation="horizontal">
                      <Checkbox
                        id={`am-${a.id}`}
                        checked={selected.has(a.id)}
                        onCheckedChange={(checked) =>
                          field.onChange(
                            checked ? [...selected, a.id] : [...selected].filter((id) => id !== a.id),
                          )
                        }
                      />
                      <FieldLabel htmlFor={`am-${a.id}`} className="font-normal">
                        {a.name}
                      </FieldLabel>
                    </Field>
                  ))}
                </div>
              );
            }}
          />
        </FieldSet>

        <FieldSet>
          <FieldLegend>Public contact details</FieldLegend>
          <FieldDescription className="-mt-1">
            Shown on the listing. All optional — renters can always use the inquiry form.
          </FieldDescription>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field data-invalid={!!errors.contactName}>
              <FieldLabel htmlFor="p-cname">Contact name</FieldLabel>
              <Input id="p-cname" className="h-10" {...form.register("contactName")} />
              <FieldError errors={[errors.contactName]} />
            </Field>
            <Field data-invalid={!!errors.contactPhone}>
              <FieldLabel htmlFor="p-cphone">Mobile number</FieldLabel>
              <Input id="p-cphone" type="tel" placeholder="09171234567" className="h-10" aria-invalid={!!errors.contactPhone} {...form.register("contactPhone")} />
              <FieldError errors={[errors.contactPhone]} />
            </Field>
            <Field data-invalid={!!errors.contactEmail}>
              <FieldLabel htmlFor="p-cemail">Email</FieldLabel>
              <Input id="p-cemail" type="email" className="h-10" aria-invalid={!!errors.contactEmail} {...form.register("contactEmail")} />
              <FieldError errors={[errors.contactEmail]} />
            </Field>
            <Field data-invalid={!!errors.facebookUrl}>
              <FieldLabel htmlFor="p-cfb">Facebook / Messenger link</FieldLabel>
              <Input id="p-cfb" type="url" placeholder="https://m.me/yourpage" className="h-10" aria-invalid={!!errors.facebookUrl} {...form.register("facebookUrl")} />
              <FieldError errors={[errors.facebookUrl]} />
            </Field>
          </div>
        </FieldSet>

        <div className="flex gap-2 border-t pt-6">
          <Button type="submit" className="h-10 px-5" disabled={isPending || (isEdit && !form.formState.isDirty)}>
            {isPending && <SpinnerIcon className="animate-spin" />}
            {isEdit ? "Save changes" : "Create property"}
          </Button>
          {!isEdit && (
            <Button type="button" variant="ghost" className="h-10" onClick={() => router.back()}>
              Cancel
            </Button>
          )}
        </div>
      </form>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Send this listing back for review?</AlertDialogTitle>
            <AlertDialogDescription>
              You changed details renters rely on. Your listing will be hidden from the public until the
              administrator approves it again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pendingValues) save(pendingValues);
              }}
            >
              Save and send for review
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
