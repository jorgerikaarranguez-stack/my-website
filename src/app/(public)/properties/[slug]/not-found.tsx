import { HouseLineIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function PropertyNotFound() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
      <EmptyState
        icon={HouseLineIcon}
        title="This listing isn't available"
        description="It may have been removed, or it's being reviewed. Browse other places to stay instead."
        action={
          <Button asChild>
            <Link href="/properties">Browse listings</Link>
          </Button>
        }
      />
    </main>
  );
}
