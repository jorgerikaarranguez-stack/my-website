import { BedIcon, EnvelopeSimpleIcon, HouseLineIcon, PhoneIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { InquiryStatusSelect } from "@/components/dashboard/inquiry-status-select";
import { InitialsAvatar } from "@/components/shared/initials-avatar";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";

export type InquiryCardData = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  message: string;
  status: string;
  created_at: string;
  properties: { name: string; slug: string };
  rooms: { name: string } | null;
};

/** One inquiry as a message card: sender, coloured status chip, listing chips, the message and reply buttons. */
export function InquiryCard({ inquiry: inq }: { inquiry: InquiryCardData }) {
  return (
    <li className="surface flex flex-col p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <InitialsAvatar name={inq.full_name} />
          <div className="min-w-0">
            <p className="truncate font-semibold">{inq.full_name}</p>
            <p className="text-sm text-muted-foreground">{formatDate(inq.created_at)}</p>
          </div>
        </div>
        <InquiryStatusSelect id={inq.id} status={inq.status} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <Link
          href={`/properties/${inq.properties.slug}`}
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 font-medium hover:bg-accent"
        >
          <HouseLineIcon className="size-[1.125rem] text-olive-strong" aria-hidden /> {inq.properties.name}
          <span className="sr-only"> (opens in a new tab)</span>
        </Link>
        {inq.rooms?.name && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 font-medium">
            <BedIcon className="size-[1.125rem] text-olive-strong" aria-hidden /> {inq.rooms.name}
          </span>
        )}
      </div>

      <p className="mt-3 rounded-2xl rounded-tl-md bg-muted/70 px-4 py-3 whitespace-pre-line">{inq.message}</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {inq.email && (
          <Button asChild variant="outline" size="sm">
            <a href={`mailto:${inq.email}?subject=${encodeURIComponent(`Re: your inquiry about ${inq.properties.name}`)}`}>
              <EnvelopeSimpleIcon /> {inq.email}
            </a>
          </Button>
        )}
        {inq.phone && (
          <Button asChild variant="outline" size="sm">
            <a href={`tel:${inq.phone}`}>
              <PhoneIcon /> {inq.phone}
            </a>
          </Button>
        )}
      </div>
    </li>
  );
}
