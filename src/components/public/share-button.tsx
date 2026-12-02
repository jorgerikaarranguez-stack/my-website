"use client";

import { FacebookLogoIcon, LinkIcon, ShareNetworkIcon } from "@phosphor-icons/react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** Share a listing: native share sheet on phones, otherwise copy link or Facebook. */
export function ShareButton({ path, title }: { path: string; title: string }) {
  const url = () => `${window.location.origin}${path}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url());
      toast.success("Link copied — paste it anywhere to share.");
    } catch {
      toast.error("Couldn't copy automatically. Copy the link from your address bar.");
    }
  };

  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url: url() });
      } catch {
        // User closed the share sheet — nothing to do.
      }
    } else {
      await copy();
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="h-10">
          <ShareNetworkIcon /> Share
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem onSelect={copy}>
          <LinkIcon /> Copy link
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() =>
            window.open(
              `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`,
              "_blank",
              "noopener,noreferrer,width=640,height=560",
            )
          }
        >
          <FacebookLogoIcon /> Share on Facebook
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={nativeShare} className="sm:hidden">
          <ShareNetworkIcon /> More options…
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
