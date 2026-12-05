import { CheckCircleIcon, CircleIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Step = { label: string; done: boolean; hint: string; href?: string; action?: string };

/**
 * Shown on a property until it is published: the four steps to get a listing
 * online, what is done, and a button for the next one.
 */
export function ListingChecklist({
  propertyId,
  status,
  roomCount,
  photoCount,
}: {
  propertyId: string;
  status: string;
  roomCount: number;
  photoCount: number;
}) {
  if (status === "published" || status === "suspended") return null;
  const base = `/dashboard/properties/${propertyId}`;
  const submitted = status === "pending";
  const steps: Step[] = [
    { label: "Details", done: true, hint: "Name, address, description and contact." },
    {
      label: "Rooms",
      done: roomCount > 0,
      hint: roomCount ? `${roomCount} ${roomCount === 1 ? "room" : "rooms"} added.` : "Add at least one room with its price.",
      href: `${base}/rooms`,
      action: "Add rooms",
    },
    {
      label: "Photos",
      done: photoCount > 0,
      hint: photoCount
        ? `${photoCount} ${photoCount === 1 ? "photo" : "photos"}.${photoCount < 3 ? " 3 or more get more inquiries." : ""}`
        : "Add photos of the outside, a room and the bathroom.",
      href: `${base}/photos`,
      action: "Add photos",
    },
    {
      label: "Submit for review",
      done: submitted,
      hint: submitted
        ? "Submitted. The administrator will review it soon."
        : "Use the Submit for review button at the top. The administrator checks it before it goes public.",
    },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);

  return (
    <section aria-labelledby="checklist-title" className="surface mb-6 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="checklist-title" className="text-lg font-semibold">
          Getting this listing online
        </h2>
        <p className="text-sm text-muted-foreground">
          {doneCount} of {steps.length} done
        </p>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className="h-full rounded-full bg-olive" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
      </div>
      <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, i) => (
          <li
            key={step.label}
            className={cn("flex gap-3 rounded-2xl p-3", step === next ? "bg-olive-muted" : "bg-muted/60")}
          >
            {step.done ? (
              <CheckCircleIcon weight="fill" className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
            ) : (
              <CircleIcon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
            )}
            <div className="min-w-0">
              <p className="font-medium">
                {i + 1}. {step.label}
                <span className="sr-only">{step.done ? " (done)" : " (to do)"}</span>
              </p>
              <p className="text-sm text-muted-foreground">{step.hint}</p>
            </div>
          </li>
        ))}
      </ol>
      {next?.href && next.action && (
        <Button asChild className="mt-4">
          <Link href={next.href}>Next: {next.action}</Link>
        </Button>
      )}
    </section>
  );
}
