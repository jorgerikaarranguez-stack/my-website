"use client";

import { MagnifyingGlassIcon, MapPinIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

type HeroSearchProps = {
  barangays: { id: number; name: string }[];
  /** "glass": for use on top of a photo: a solid white pill with a deeper shadow (fields stay easy to read). */
  variant?: "solid" | "glass";
};

const ANY = "any";

/** Homepage search: sends the visitor to /properties with the filters in the URL. */
export function HeroSearch({ barangays, variant = "solid" }: HeroSearchProps) {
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
      className={cn(
        "flex flex-col gap-2 rounded-[1.75rem] border border-border/70 bg-card p-2 shadow-card sm:flex-row sm:rounded-full sm:items-center",
        variant === "glass" && "border-white/70 p-2.5 text-foreground shadow-[0_24px_60px_-20px_rgb(0_0_0/0.55)]",
      )}
    >
      <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-0 sm:rounded-full sm:bg-card">
        <label className={cn("relative flex-1 rounded-full has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50", variant === "glass" && "bg-muted sm:bg-transparent")}>
          <span className="sr-only">Search by name or place</span>
          <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Boarding house name or street"
            className="h-12 border-0 bg-transparent pl-11 text-base shadow-none focus-visible:ring-0"
            maxLength={80}
          />
        </label>
        <div className="hidden h-8 w-px bg-border sm:block" aria-hidden />
        <Select value={barangay} onValueChange={setBarangay}>
          <SelectTrigger
            className={cn(
              "h-12! w-full border-0 bg-transparent text-base shadow-none sm:w-56 *:data-[slot=select-value]:flex-1 *:data-[slot=select-value]:text-left",
              variant === "glass" && "bg-muted! sm:bg-transparent!",
            )}
            aria-label="Barangay">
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
      </div>
      <Button
        type="submit"
        className={cn("h-12 px-7 text-base", variant === "glass" && "bg-olive-strong text-white hover:bg-olive-strong/90")}
      >
        Search
      </Button>
    </form>
  );
}
