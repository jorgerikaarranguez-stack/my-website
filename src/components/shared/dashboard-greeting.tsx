import { InitialsAvatar } from "@/components/shared/initials-avatar";

/** Friendly page top for the overview pages: avatar, "Hi, name", a short line and actions. */
export function DashboardGreeting({
  name,
  title,
  description,
  actions,
}: {
  name: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-4">
        <InitialsAvatar name={name} className="size-12 text-base sm:size-14" />
        <div className="min-w-0">
          <p className="text-muted-foreground">Hi, {name.split(" ")[0]}</p>
          <h1 className="text-[1.75rem] leading-tight font-bold tracking-[-0.02em] text-balance sm:text-[2rem]">{title}</h1>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
