import { CaretDownIcon, MagnifyingGlassIcon } from "@phosphor-icons/react/ssr";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type FilterBarProps = {
  action: string;
  q?: string;
  placeholder: string;
  select?: { name: string; label: string; value?: string; options: { value: string; label: string }[] };
};

/**
 * Search + filter for admin lists. A plain GET form: filters live in the URL,
 * it works without JavaScript, and links to filtered views can be shared.
 */
export function FilterBar({ action, q, placeholder, select }: FilterBarProps) {
  return (
    <form action={action} method="get" role="search" className="mb-6 flex flex-col gap-2 sm:flex-row">
      <label className="relative flex-1">
        <span className="sr-only">Search</span>
        <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input name="q" defaultValue={q} placeholder={placeholder} className="pl-11" maxLength={80} />
      </label>
      {select && (
        <label className="relative sm:w-56">
          <span className="sr-only">{select.label}</span>
          <select
            name={select.name}
            defaultValue={select.value ?? ""}
            className="h-11 w-full cursor-pointer appearance-none rounded-full border border-input bg-card pr-11 pl-4 text-[0.9375rem] font-medium transition-colors hover:border-foreground/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <option value="">{select.label}: all</option>
            {select.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <CaretDownIcon className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        </label>
      )}
      <Button type="submit" variant="outline">
        Apply
      </Button>
    </form>
  );
}
