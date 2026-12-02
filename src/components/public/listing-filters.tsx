"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { ListingFilters as Filters } from "@/lib/validations/listings";
import type { Lookups } from "@/server/queries/listings";

const ANY = "any";

type ListingFiltersProps = {
  lookups: Lookups;
  filters: Filters;
  /** Called after applying (e.g. to close the mobile sheet). */
  onApplied?: () => void;
  idPrefix?: string;
};

/**
 * Filter form. Changes are collected locally and applied together, so the
 * page doesn't reload on every click; the URL is the single source of truth.
 */
export function ListingFilters({ lookups, filters, onApplied, idPrefix = "f" }: ListingFiltersProps) {
  const router = useRouter();
  const [q, setQ] = useState(filters.q ?? "");
  const [barangay, setBarangay] = useState(filters.barangay ? String(filters.barangay) : ANY);
  const [type, setType] = useState(filters.type ? String(filters.type) : ANY);
  const [min, setMin] = useState(filters.min ? String(filters.min) : "");
  const [max, setMax] = useState(filters.max ? String(filters.max) : "");
  const [available, setAvailable] = useState(filters.available);
  const [amenities, setAmenities] = useState<number[]>(filters.amenities);

  const priceError = min && max && Number(min) > Number(max) ? "Minimum is higher than maximum." : null;

  const apply = (event: React.FormEvent) => {
    event.preventDefault();
    if (priceError) return;
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (barangay !== ANY) params.set("barangay", barangay);
    if (type !== ANY) params.set("type", type);
    if (min) params.set("min", min);
    if (max) params.set("max", max);
    if (available) params.set("available", "1");
    if (amenities.length) params.set("amenities", amenities.join(","));
    if (filters.sort) params.set("sort", filters.sort);
    router.push(`/properties${params.size ? `?${params}` : ""}`, { scroll: false });
    onApplied?.();
  };

  const clear = () => {
    router.push("/properties", { scroll: false });
    onApplied?.();
  };

  const toggleAmenity = (id: number, checked: boolean) =>
    setAmenities((current) => (checked ? [...current, id] : current.filter((a) => a !== id)));

  return (
    <form onSubmit={apply} className="space-y-6" role="search" aria-label="Filter listings">
      <FieldGroup className="gap-5">
        <Field>
          <FieldLabel htmlFor={`${idPrefix}-q`}>Search</FieldLabel>
          <Input
            id={`${idPrefix}-q`}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Name, street, or barangay"
            maxLength={80}
            className="h-10"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor={`${idPrefix}-barangay`}>Barangay</FieldLabel>
          <Select value={barangay} onValueChange={setBarangay}>
            <SelectTrigger id={`${idPrefix}-barangay`} className="h-10! w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Any barangay</SelectItem>
              {lookups.barangays.map((b) => (
                <SelectItem key={b.id} value={String(b.id)}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field>
          <FieldLabel htmlFor={`${idPrefix}-type`}>Room type</FieldLabel>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger id={`${idPrefix}-type`} className="h-10! w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Any type</SelectItem>
              {lookups.roomTypes.map((t) => (
                <SelectItem key={t.id} value={String(t.id)}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <FieldSet>
          <FieldLegend variant="label">Monthly price (₱)</FieldLegend>
          <div className="grid grid-cols-2 gap-2">
            <Input
              aria-label="Minimum price"
              inputMode="numeric"
              placeholder="Min"
              value={min}
              onChange={(e) => setMin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="h-10"
              aria-invalid={!!priceError}
            />
            <Input
              aria-label="Maximum price"
              inputMode="numeric"
              placeholder="Max"
              value={max}
              onChange={(e) => setMax(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="h-10"
              aria-invalid={!!priceError}
            />
          </div>
          {priceError && (
            <p role="alert" className="text-sm text-destructive">
              {priceError}
            </p>
          )}
        </FieldSet>

        <Field orientation="horizontal">
          <Checkbox
            id={`${idPrefix}-available`}
            checked={available}
            onCheckedChange={(v) => setAvailable(v === true)}
          />
          <FieldLabel htmlFor={`${idPrefix}-available`} className="font-normal">
            Only show places with open slots
          </FieldLabel>
        </Field>

        <FieldSet>
          <FieldLegend variant="label">Amenities</FieldLegend>
          <div className="grid gap-2.5">
            {lookups.amenities.map((a) => (
              <Field key={a.id} orientation="horizontal">
                <Checkbox
                  id={`${idPrefix}-amenity-${a.id}`}
                  checked={amenities.includes(a.id)}
                  onCheckedChange={(v) => toggleAmenity(a.id, v === true)}
                />
                <FieldLabel htmlFor={`${idPrefix}-amenity-${a.id}`} className="font-normal">
                  {a.name}
                </FieldLabel>
              </Field>
            ))}
          </div>
        </FieldSet>
      </FieldGroup>

      <div className="flex gap-2">
        <Button type="submit" className="h-10 flex-1">
          Apply filters
        </Button>
        <Button type="button" variant="ghost" className="h-10" onClick={clear}>
          Clear
        </Button>
      </div>
    </form>
  );
}
