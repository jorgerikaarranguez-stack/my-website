"use client";

import { ImageSquareIcon, SpinnerIcon, StarIcon, TrashIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { PropertyImage } from "@/components/public/property-image";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PHOTO_BUCKET } from "@/lib/photos";
import { createClient } from "@/lib/supabase/client";
import { useIsHydrated } from "@/lib/use-is-hydrated";
import { deletePhotoAction, recordPhotoAction, setCoverPhotoAction } from "@/server/actions/photos";

const MAX_PHOTOS = 10;
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

type Photo = { id: string; storage_path: string; is_cover: boolean };

type PhotoManagerProps = {
  landlordId: string;
  propertyId: string;
  propertyStatus: string;
  photos: Photo[];
};

/**
 * Uploads go directly from the browser to Supabase Storage (fast, and large
 * files never pass through our server). Storage policies only allow writing
 * into this landlord's own folder; the server action then records the photo.
 */
export function PhotoManager({ landlordId, propertyId, propertyStatus, photos }: PhotoManagerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const remaining = MAX_PHOTOS - photos.length;
  const hydrated = useIsHydrated();
  const blocked = !hydrated || !!uploading || remaining <= 0;

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = [...files];

    const rejected = list.filter((f) => !TYPES[f.type] || f.size > MAX_BYTES);
    if (rejected.length) {
      toast.error(`${rejected.map((f) => f.name).join(", ")}: use JPG, PNG, or WebP images up to 5 MB.`);
    }
    const accepted = list.filter((f) => TYPES[f.type] && f.size <= MAX_BYTES).slice(0, remaining);
    if (list.length - rejected.length > remaining) {
      toast.warning(`Only ${remaining} more photo${remaining === 1 ? "" : "s"} allowed (maximum ${MAX_PHOTOS}).`);
    }

    const supabase = createClient();
    let sentToReview = false;
    for (const [i, file] of accepted.entries()) {
      setUploading(`Uploading ${i + 1} of ${accepted.length}…`);
      const path = `${landlordId}/${propertyId}/${crypto.randomUUID()}.${TYPES[file.type]}`;
      const { error } = await supabase.storage
        .from(PHOTO_BUCKET)
        .upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
      if (error) {
        toast.error(`${file.name}: upload failed (${error.message}).`);
        continue;
      }
      const result = await recordPhotoAction({ propertyId, storagePath: path });
      if (!result.ok) toast.error(`${file.name}: ${result.error}`);
      else if (result.data?.sentToReview) sentToReview = true;
    }
    setUploading(null);
    if (inputRef.current) inputRef.current.value = "";
    if (accepted.length) {
      toast.success(sentToReview ? "Photos added — your listing was sent back for review." : "Photos added.");
    }
  };

  const makeCover = async (photoId: string) => {
    setBusyId(photoId);
    const result = await setCoverPhotoAction(photoId);
    setBusyId(null);
    if (result.ok) toast.success("Cover photo updated.");
    else toast.error(result.error);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-lg border border-dashed bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-medium">Upload photos</p>
          <p className="text-sm text-muted-foreground">
            JPG, PNG, or WebP · up to 5 MB each · {photos.length} of {MAX_PHOTOS} used.
            {propertyStatus === "published" && " Adding or removing photos sends a live listing back for review."}
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          id="photo-upload"
          onChange={(e) => upload(e.target.files)}
          disabled={blocked}
        />
        <Button asChild className="h-10 shrink-0">
          <label htmlFor="photo-upload" aria-disabled={blocked} className={blocked ? "pointer-events-none opacity-50" : "cursor-pointer"}>
            {uploading ? <SpinnerIcon className="animate-spin" /> : <UploadSimpleIcon />}
            {uploading ?? "Choose photos"}
          </label>
        </Button>
      </div>

      {photos.length === 0 ? (
        <div className="flex flex-col items-center py-10 text-center text-muted-foreground">
          <ImageSquareIcon className="size-10 text-brand" />
          <p className="mt-3 font-medium text-foreground">No photos yet</p>
          <p className="text-sm">Listings with clear photos of the rooms and building get more inquiries.</p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((photo, i) => (
            <li key={photo.id} className="overflow-hidden rounded-lg border bg-card">
              <div className="relative aspect-[4/3]">
                <PropertyImage path={photo.storage_path} alt={`Photo ${i + 1}`} sizes="(min-width: 1024px) 33vw, 50vw" />
                {photo.is_cover && (
                  <Badge variant="brand" className="absolute top-2 left-2 bg-card/95">
                    <StarIcon weight="fill" className="text-brand" /> Cover
                  </Badge>
                )}
              </div>
              <div className="flex justify-between gap-1 p-2">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={photo.is_cover || busyId === photo.id}
                  onClick={() => makeCover(photo.id)}
                >
                  <StarIcon /> {photo.is_cover ? "Cover photo" : "Make cover"}
                </Button>
                <ConfirmDialog
                  trigger={
                    <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" aria-label={`Delete photo ${i + 1}`}>
                      <TrashIcon /> Delete
                    </Button>
                  }
                  title="Delete this photo?"
                  description="The file is removed permanently."
                  confirmLabel="Delete photo"
                  destructive
                  action={() => deletePhotoAction(photo.id)}
                  successMessage="Photo deleted."
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
