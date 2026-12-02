"use client";

import { MagnifyingGlassIcon, MapPinIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type HeroSearchProps = { barangays: { id: number; name: string }[] };

const ANY = "any";

/** Homepage search: sends the visitor to /properties with the filters in the URL. */
export function HeroSearch({ barangays }: HeroSearchProps) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [barangay, setBarangay] = useState(ANY);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (barangay !== ANY) params.set("barangay", barangay);
    router.push(`/properties${params.size ? `?${params}` : ""}`);
  };

  return (
    <form
      onSubmit={onSubmit}
      role="search"
      className="flex flex-col gap-2 rounded-xl border bg-card p-2 shadow-[0_12px_32px_-16px_rgb(55_31_23/0.35)] sm:flex-row sm:items-center"
    >
      <label className="relative flex-1">
        <span className="sr-only">Search by name or place</span>
        <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Boarding house name or street"
          className="h-12 border-0 bg-transparent pl-10 text-base shadow-none focus-visible:ring-0"
          maxLength={80}
        />
      </label>
      <div className="hidden h-8 w-px bg-border sm:block" aria-hidden />
      <Select value={barangay} onValueChange={setBarangay}>
        <SelectTrigger
          className="h-12! w-full border-0 bg-transparent text-base shadow-none focus-visible:ring-0 sm:w-56"
          aria-label="Barangay"
        >
          <MapPinIcon className="size-5 text-muted-foreground" />
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>Any barangay</SelectItem>
          {barangays.map((b) => (
            <SelectItem key={b.id} value={String(b.id)}>
              {b.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button type="submit" className="h-12 px-6 text-base">
        Search
      </Button>
    </form>
  );
}
