import { FlaskIcon } from "@phosphor-icons/react/ssr";

import { Badge } from "@/components/ui/badge";

/** Marks fictional demonstration listings (properties.is_sample). */
export function SampleBadge({ className }: { className?: string }) {
  return (
    <Badge variant="info" className={className} title="A fictional listing used to demonstrate Abodee">
      <FlaskIcon /> Sample listing
    </Badge>
  );
}
