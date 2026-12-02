import type { Icon } from "@phosphor-icons/react";

type EmptyStateProps = {
  icon: Icon;
  title: string;
  description: string;
  action?: React.ReactNode;
};

/** Friendly "nothing here yet": an icon, one sentence, and a clear next step. */
export function EmptyState({ icon: IconComponent, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-input bg-card px-6 py-14 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-olive-muted">
        <IconComponent weight="duotone" className="size-8 text-olive-strong" aria-hidden />
      </span>
      <h2 className="mt-5 text-lg font-semibold">{title}</h2>
      <p className="mt-1.5 max-w-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
