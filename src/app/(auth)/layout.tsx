import { BuildingsIcon, ChatsCircleIcon, ShieldCheckIcon } from "@phosphor-icons/react/ssr";

import { Logo } from "@/components/shared/logo";
import { siteConfig } from "@/lib/constants";

const points = [
  { icon: BuildingsIcon, text: "List every boarding house you own from one dashboard." },
  { icon: ChatsCircleIcon, text: "Receive inquiries from students and workers in Mati." },
  { icon: ShieldCheckIcon, text: "Listings are reviewed before going public, so renters can trust them." },
];

/** Split layout for login and registration: brand panel + form. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-svh bg-background [--background:#f5f0e6] lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <Logo inverted />
        <div className="max-w-md space-y-8">
          <h2 className="font-heading text-4xl leading-tight font-semibold">
            A home base for boarding houses in {siteConfig.city}.
          </h2>
          <ul className="space-y-4">
            {points.map(({ icon: Icon, text }) => (
              <li key={text} className="flex gap-3 text-sidebar-foreground/85">
                <Icon className="mt-0.5 size-5 shrink-0 text-sidebar-primary" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-sidebar-primary">
          {siteConfig.city}, {siteConfig.province}
        </p>
      </aside>

      <main id="main-content" tabIndex={-1} className="flex flex-col px-4 py-8 outline-none sm:px-6">
        <Logo className="lg:hidden" />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>
      </main>
    </div>
  );
}
