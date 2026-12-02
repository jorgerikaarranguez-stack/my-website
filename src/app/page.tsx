// TEMPORARY design-system preview (Phase 2).
// Replaced by the real homepage in Phase 4. Contains no real data.
import {
  BathtubIcon,
  BedIcon,
  HouseLineIcon,
  MapPinIcon,
  StarIcon,
  WifiHighIcon,
} from "@phosphor-icons/react/ssr";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { siteConfig } from "@/lib/constants";
import { formatPeso } from "@/lib/format";

const swatches = [
  { name: "Birch Tree", hex: "#F6F0E6", role: "Background" },
  { name: "Oak Bark", hex: "#371F17", role: "Text" },
  { name: "Rustic Leather", hex: "#5E3E2E", role: "Primary" },
  { name: "Cabin Logs", hex: "#936538", role: "Brand highlight" },
  { name: "Sandbox", hex: "#BDAE8F", role: "Borders" },
  { name: "River Blue", hex: "#5F6D6C", role: "Info / secondary" },
  { name: "Evergreen", hex: "#6D6A46", role: "Success" },
  { name: "Forest Floor", hex: "#403F34", role: "Dashboard sidebar" },
];

export default function DesignPreviewPage() {
  return (
    <main className="mx-auto w-full max-w-5xl space-y-12 px-4 py-12 sm:px-6">
      <header className="space-y-3">
        <Badge variant="warning">Temporary page · Phase 2 setup check</Badge>
        <h1 className="font-heading text-4xl font-semibold tracking-tight sm:text-5xl">
          <HouseLineIcon className="mr-2 inline size-10 align-[-6px] text-brand" />
          {siteConfig.name}
        </h1>
        <p className="max-w-xl text-muted-foreground">
          Design system preview: colours, typography, and core components. The
          real homepage is built in Phase 4.
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="font-heading text-2xl font-semibold">Palette</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {swatches.map((s) => (
            <li key={s.hex} className="overflow-hidden rounded-lg border bg-card">
              <div className="h-16" style={{ backgroundColor: s.hex }} />
              <div className="p-3 text-sm">
                <p className="font-medium">{s.name}</p>
                <p className="text-muted-foreground">
                  {s.hex} · {s.role}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="font-heading text-2xl font-semibold">Components</h2>
        <div className="flex flex-wrap gap-3">
          <Button>Primary action</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Delete</Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="success">Published</Badge>
          <Badge variant="warning">Pending</Badge>
          <Badge variant="destructive">Rejected</Badge>
          <Badge variant="info">Responded</Badge>
          <Badge variant="secondary">Draft</Badge>
          <Badge variant="brand">
            <StarIcon weight="fill" className="text-brand" /> Featured
          </Badge>
        </div>
        <div className="max-w-sm">
          <Input placeholder="Search by name or barangay…" aria-label="Search preview" />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-heading text-2xl font-semibold">Sample card (fictional data)</h2>
        <article className="max-w-sm overflow-hidden rounded-lg border bg-card">
          <div className="flex aspect-[4/3] items-center justify-center bg-muted text-muted-foreground">
            Photo placeholder
          </div>
          <div className="space-y-2 p-4">
            <h3 className="font-semibold">Sample Boarding House</h3>
            <p className="flex items-center gap-1 text-sm text-muted-foreground">
              <MapPinIcon /> Barangay name, {siteConfig.city}
            </p>
            <div className="flex gap-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-1"><BedIcon /> 3 slots</span>
              <span className="flex items-center gap-1"><WifiHighIcon /> Wi-Fi</span>
              <span className="flex items-center gap-1"><BathtubIcon /> Own CR</span>
            </div>
            <p className="text-lg font-semibold text-primary">
              From {formatPeso(1500)}
              <span className="text-sm font-normal text-muted-foreground"> / head</span>
            </p>
          </div>
        </article>
      </section>
    </main>
  );
}
