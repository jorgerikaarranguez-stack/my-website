import { cn } from "@/lib/utils";

const TONES = [
  "bg-olive-muted text-olive-strong",
  "bg-info-muted text-info",
  "bg-brand-muted text-[#7a4f12]",
  "bg-sidebar-primary text-sidebar-primary-foreground",
] as const;

/** Round avatar with a person's initials; the colour is picked from the name so it stays the same everywhere. */
export function InitialsAvatar({ name, className }: { name: string; className?: string }) {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?";
  const tone = TONES[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % TONES.length];
  return (
    <span
      aria-hidden
      className={cn("flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-bold", tone, className)}
    >
      {initials}
    </span>
  );
}
