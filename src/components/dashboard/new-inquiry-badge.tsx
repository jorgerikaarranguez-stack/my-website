import { getNewInquiryCount } from "@/server/queries/landlord";

/**
 * Number of new inquiries, shown on "Inquiries" in the landlord menus.
 * `dot` is the small version that sits on the phone menu icon.
 */
export async function NewInquiryBadge({ dot = false }: { dot?: boolean }) {
  const count = await getNewInquiryCount();
  if (!count) return null;
  const label = count > 99 ? "99+" : String(count);
  return dot ? (
    <span className="absolute -top-0.5 -right-0.5 flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-warning px-1 text-[0.6875rem] leading-none font-bold text-white ring-2 ring-sidebar">
      {label}
      <span className="sr-only"> new</span>
    </span>
  ) : (
    <span className="relative ml-auto rounded-full bg-warning px-2 py-0.5 text-xs font-bold text-white tabular-nums">
      {label}
      <span className="sr-only"> new</span>
    </span>
  );
}
