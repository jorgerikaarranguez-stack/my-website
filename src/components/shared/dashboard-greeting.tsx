import { InitialsAvatar } from "@/components/shared/initials-avatar";
import { BannerActions, GlassBanner } from "@/components/shared/page-header";

/** Overview pages: the olive glass banner with the person's initials, "Hi, name", a title and actions. */
export function DashboardGreeting({
  name,
  avatarUrl,
  title,
  description,
  actions,
}: {
  name: string;
  /** Profile picture URL; initials are shown when missing. */
  avatarUrl?: string | null;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <GlassBanner>
      <div className="flex min-w-0 items-center gap-4">
        <span className="rounded-full border border-white/30 bg-white/15 p-1 backdrop-blur-md">
          <InitialsAvatar name={name} src={avatarUrl} className="size-12 bg-white text-base text-[#1e2418] sm:size-14" />
        </span>
        <div className="min-w-0">
          <p className="text-white/85">Hi, {name.split(" ")[0]}</p>
          <h1 className="text-[1.75rem] leading-tight font-bold tracking-[-0.02em] text-balance text-white sm:text-[2.25rem]">
            {title}
          </h1>
          {description && <p className="mt-0.5 text-sm text-white/85">{description}</p>}
        </div>
      </div>
      {actions && <BannerActions>{actions}</BannerActions>}
    </GlassBanner>
  );
}
