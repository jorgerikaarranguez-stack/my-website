import type { Icon } from "@phosphor-icons/react";

/**
 * Title banner for dashboard pages: an olive gradient panel with soft glowing
 * leaf-green shapes behind a frosted-glass icon tile (the owner asked for a
 * green glass look so pages don't feel like plain text). Buttons and links
 * passed in are restyled to stand out on the green.
 */
export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  icon: IconComponent,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  eyebrow?: React.ReactNode;
  icon?: Icon;
}) {
  return (
    <GlassBanner>
      <div className="flex min-w-0 items-start gap-4">
        {IconComponent && (
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 shadow-[inset_0_1px_0_rgb(255_255_255/0.3)] backdrop-blur-md">
            <IconComponent className="size-7 text-white" aria-hidden />
          </span>
        )}
        <div className="min-w-0 space-y-1.5">
          {eyebrow && <div className="[&_a]:text-white/90">{eyebrow}</div>}
          <h1 className="text-[1.75rem] leading-tight font-bold tracking-[-0.02em] text-balance text-white sm:text-[2.25rem]">
            {title}
          </h1>
          {description && (
            <div className="max-w-2xl text-white/85 [&_a]:font-semibold [&_a]:text-white [&_a]:underline [&_a]:decoration-white/50 [&_a]:underline-offset-4">
              {description}
            </div>
          )}
        </div>
      </div>
      {actions && <BannerActions>{actions}</BannerActions>}
    </GlassBanner>
  );
}

/** The olive glass panel itself, shared by page headers and the overview greeting. */
export function GlassBanner({ children }: { children: React.ReactNode }) {
  return (
    <header className="relative mb-8 overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#5d6e3f] via-[#4a5a32] to-[#2a3222] p-6 text-white shadow-[0_20px_50px_-24px_rgb(30_36_24/0.6)] sm:p-8">
      {/* Soft glowing shapes behind the glass. Decorative only. */}
      <span aria-hidden className="pointer-events-none absolute -top-20 -right-16 size-72 rounded-full bg-[#a9bd75]/35 blur-3xl" />
      <span aria-hidden className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-[#d4dfae]/20 blur-3xl" />
      <span aria-hidden className="pointer-events-none absolute top-6 right-1/4 hidden size-24 rounded-full border border-white/15 bg-white/5 backdrop-blur-sm lg:block" />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">{children}</div>
    </header>
  );
}

/** Actions on the green banner: main buttons turn white, outline buttons turn to glass. */
export function BannerActions({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex shrink-0 flex-wrap gap-2 [&_[data-variant=default]]:bg-white [&_[data-variant=default]]:text-[#1e2418] [&_[data-variant=default]]:hover:bg-white/90 [&_[data-variant=ghost]]:text-white [&_[data-variant=ghost]]:hover:bg-white/15 [&_[data-variant=outline]]:border-white/40 [&_[data-variant=outline]]:bg-white/15 [&_[data-variant=outline]]:text-white [&_[data-variant=outline]]:backdrop-blur-md [&_[data-variant=outline]]:hover:bg-white/25">
      {children}
    </div>
  );
}
