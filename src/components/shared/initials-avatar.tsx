import { cn } from "@/lib/utils";

const TONES = [
  "bg-olive-muted text-olive-strong",
  "bg-info-muted text-info",
  "bg-brand-muted text-[#7a4f12]",
  "bg-sidebar-primary text-sidebar-primary-foreground",
] as const;

/**
 * Round avatar: the person's profile picture when they have one, otherwise
 * their initials (the colour is picked from the name so it stays the same).
 */
export function InitialsAvatar({ name, src, className }: { name: string; src?: string | null; className?: string }) {
  if (src) {
    return (
      // A plain <img>: avatars are small, already resized on upload, and come from our own storage.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        loading="lazy"
        className={cn("size-11 shrink-0 rounded-full bg-muted object-cover", className)}
      />
    );
  }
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
