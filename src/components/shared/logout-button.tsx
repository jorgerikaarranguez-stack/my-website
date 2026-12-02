import { SignOutIcon } from "@phosphor-icons/react/ssr";

import { cn } from "@/lib/utils";
import { logoutAction } from "@/server/actions/auth";

/** Logs out via a server action. A plain <form> works even before JavaScript loads. */
export function LogoutButton({ className }: { className?: string }) {
  return (
    <form action={logoutAction}>
      <button
        type="submit"
        className={cn(
          "flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-sidebar-ring/50 focus-visible:outline-none",
          className,
        )}
      >
        <SignOutIcon className="size-5" />
        Log out
      </button>
    </form>
  );
}
