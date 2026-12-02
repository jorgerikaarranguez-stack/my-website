"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { statusLabel, statusVariant, type StatusKind } from "@/components/shared/status-badge";
import { cn } from "@/lib/utils";

/** Chip colours per status family: tinted background, strong text, a dot. */
const CHIP: Record<string, string> = {
  success: "bg-success-muted text-success",
  warning: "bg-warning-muted text-warning",
  destructive: "bg-destructive-muted text-destructive",
  info: "bg-info-muted text-info",
  brand: "bg-brand-muted text-primary",
  secondary: "bg-muted text-muted-foreground",
};

const DOT: Record<string, string> = {
  success: "bg-success",
  warning: "bg-warning",
  destructive: "bg-destructive",
  info: "bg-info",
  brand: "bg-primary",
  secondary: "bg-muted-foreground",
};

/**
 * A status dropdown that looks like the status itself: a coloured chip with a
 * dot. The menu lists every status with its colour, the current one ticked.
 */
export function StatusSelect({
  kind,
  value,
  options,
  onChange,
  disabled,
  label,
}: {
  kind: StatusKind;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger
        aria-label={label}
        className={cn(
          "h-10! w-auto min-w-36 gap-2 border-transparent font-semibold shadow-none transition-[filter] hover:border-transparent hover:brightness-[0.97] disabled:opacity-70 [&_svg]:text-current! [&_svg]:opacity-70",
          CHIP[statusVariant(kind, value)],
        )}
      >
        {/* The selected option's own dot shows inside the value. */}
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end" position="popper" className="min-w-48">
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", DOT[statusVariant(kind, option)])} />
            {statusLabel(kind, option)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
