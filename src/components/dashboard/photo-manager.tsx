"use client";

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  ImageSquareIcon,
  SpinnerIcon,
  StarIcon,
  TrashIcon,
  UploadSimpleIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { PropertyImage } from "@/components/public/property-image";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PHOTO_BUCKET } from "@/lib/photos";
import { formatBytes, prepareImage, PrepareImageError } from "@/lib/prepare-image";
import { createClient } from "@/lib/supabase/client";
import { useIsHydrated } from "@/lib/use-is-hydrated";
import { deletePhotoAction, movePhotoAction, recordPhotoAction, setCoverPhotoAction } from "@/server/actions/photos";

const MAX_PHOTOS = 10;

type Photo = { id: string; storage_path: string; is_cover: boolean };

type PhotoManagerProps = {
  landlordId: string;
  propertyId: string;
  propertyStatus: string;
  photos: Photo[];
};

type QueueItem = {
  key: string;
  name: string;
  status: "waiting" | "preparing" | "uploading" | "saving" | "done" | "error";
  detail?: string;
};

const STATUS_TEXT: Record<QueueItem["status"], string> = {
  waiting: "Waiting…",
  preparing: "Resizing…",
  uploading: "Uploading…",
  saving: "Saving…",
  done: "Added",
  error: "Not added",
};

/**
 * Photo manager for one property.
 *
 * Each photo is resized and compressed in the browser first (max 1600px,
 * WebP/JPEG, about 1 MB), then uploaded straight to Supabase Storage with the
 * landlord's own login — the file never passes through our server, and storage
 * policies only allow writing into this landlord's own folder. A server action
 * then records the photo. Progress and errors stay visible until dismissed.
 */
export function PhotoManager({ landlordId, propertyId, propertyStatus, photos }: PhotoManagerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const hydrated = useIsHydrated();
  const uploading = queue.some((q) => !["done", "error"].includes(q.status));
  const remaining = MAX_PHOTOS - photos.length;
  const blocked = !hydrated || uploading || remaining <= 0;

  const update = (key: string, patch: Partial<QueueItem>) =>
    setQueue((items) => items.map((item) => (item.key === key ? { ...item, ...patch } : item)));

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = [...files];
    const items: QueueItem[] = list.map((file, i) => ({
      key: `${Date.now()}-${i}`,
      name: file.name,
      status: i < remaining ? "waiting" : "error",
      detail: i < remaining ? undefined : `Limit reached — a property can have ${MAX_PHOTOS} photos.`,
    }));
    setQueue(items);

    const supabase = createClient();
    let added = 0;
    let sentToReview = false;

    for (const [i, file] of list.entries()) {
      const { key } = items[i];
      if (i >= remaining) continue;

      try {
        update(key, { status: "preparing" });
        const prepared = await prepareImage(file);

        update(key, { status: "uploading" });
        const path = `${landlordId}/${propertyId}/${crypto.randomUUID()}.${prepared.ext}`;
        const { error } = await supabase.storage
          .from(PHOTO_BUCKET)
          .upload(path, prepared.blob, { contentType: prepared.type, cacheControl: "31536000", upsert: false });
        if (error) throw new Error(`Upload failed: ${error.message}`);

        update(key, { status: "saving" });
        const result = await recordPhotoAction({ propertyId, storagePath: path });
        if (!result.ok) throw new Error(result.error);
        if (result.data?.sentToReview) sentToReview = true;

        added += 1;
        update(key, {
          status: "done",
          detail: `${prepared.width}×${prepared.height}, ${formatBytes(file.size)} → ${formatBytes(prepared.blob.size)}`,
        });
      } catch (err) {
        const message =
          err instanceof PrepareImageError || err instanceof Error ? err.message : "Something went wrong. Try again.";
        update(key, { status: "error", detail: message });
      }
    }

    if (inputRef.current) inputRef.current.value = "";
    if (added) {
      toast.success(
        sentToReview
          ? `${added} photo${added === 1 ? "" : "s"} added — your listing was sent back for review.`
          : `${added} photo${added === 1 ? "" : "s"} added.`,
      );
    }
  };

  const run = async (photoId: string, action: () => Promise<{ ok: boolean; error?: string }>, success?: string) => {
    setBusyId(photoId);
    const result = await action();
    setBusyId(null);
    if (!result.ok) toast.error(result.error ?? "Something went wrong.");
    else if (success) toast.success(success);
  };

  const done = queue.filter((q) => q.status === "done" || q.status === "error").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-dashed bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-medium">Upload photos</p>
          <p className="text-sm text-muted-foreground">
            Photos straight from your phone are fine — they&apos;re resized automatically. {photos.length} of {MAX_PHOTOS}{" "}
            used.
            {propertyStatus === "published" && " Adding or removing photos sends a live listing back for review."}
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          multiple
          className="sr-only"
          id="photo-upload"
          onChange={(e) => upload(e.target.files)}
          disabled={blocked}
        />
        <Button asChild className="h-11 shrink-0 px-5">
          <label
            htmlFor="photo-upload"
            aria-disabled={blocked}
            className={blocked ? "pointer-events-none opacity-50" : "cursor-pointer"}
          >
            {uploading ? <SpinnerIcon className="animate-spin" /> : <UploadSimpleIcon />}
            {uploading ? "Uploading…" : remaining <= 0 ? "Photo limit reached" : "Choose photos"}
          </label>
        </Button>
      </div>

      {queue.length > 0 && (
        <section aria-label="Upload progress" className="rounded-2xl border bg-card shadow-card p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-sm font-medium">
              {uploading ? `Processing ${Math.min(done + 1, queue.length)} of ${queue.length}` : "Upload finished"}
            </p>
            {!uploading && (
              <Button variant="ghost" size="sm" onClick={() => setQueue([])}>
                Clear
              </Button>
            )}
          </div>
          <div
            className="mb-3 h-2 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={queue.length}
            aria-valuenow={done}
            aria-label="Upload progress"
          >
            <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${(done / queue.length) * 100}%` }} />
          </div>
          <ul className="space-y-2" aria-live="polite">
            {queue.map((item) => (
              <li key={item.key} className="flex items-start gap-2 text-sm">
                {item.status === "done" ? (
                  <CheckCircleIcon weight="fill" className="mt-0.5 size-4 shrink-0 text-success" />
                ) : item.status === "error" ? (
                  <WarningCircleIcon weight="fill" className="mt-0.5 size-4 shrink-0 text-destructive" />
                ) : (
                  <SpinnerIcon className="mt-0.5 size-4 shrink-0 animate-spin text-muted-foreground" />
                )}
                <div className="min-w-0">
                  <p>
                    <span className="font-medium break-all">{item.name}</span>{" "}
                    <span className={item.status === "error" ? "text-destructive" : "text-muted-foreground"}>
                      — {STATUS_TEXT[item.status]}
                    </span>
                  </p>
                  {item.detail && (
                    <p className={item.status === "error" ? "text-destructive" : "text-muted-foreground"}>{item.detail}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {photos.length === 0 ? (
        <div className="flex flex-col items-center py-10 text-center text-muted-foreground">
          <ImageSquareIcon className="size-10 text-brand" />
          <p className="mt-3 font-medium text-foreground">No photos yet</p>
          <p className="text-sm">Listings with clear photos of the rooms and building get more inquiries.</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Photos appear on your listing in this order, with the cover photo shown first.
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((photo, i) => (
              <li key={photo.id} className="overflow-hidden rounded-2xl border bg-card shadow-card">
                <div className="relative aspect-[4/3]">
                  <PropertyImage path={photo.storage_path} alt={`Photo ${i + 1}`} sizes="(min-width: 1024px) 33vw, 50vw" />
                  <Badge variant="secondary" className="absolute top-2 right-2 bg-card/95">
                    {i + 1}
                  </Badge>
                  {photo.is_cover && (
                    <Badge variant="brand" className="absolute top-2 left-2 bg-card/95">
                      <StarIcon weight="fill" className="text-brand" /> Cover
                    </Badge>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1 p-2">
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon-lg"
                      disabled={i === 0 || busyId === photo.id}
                      onClick={() => run(photo.id, () => movePhotoAction(photo.id, "earlier"))}
                      aria-label={`Move photo ${i + 1} earlier`}
                    >
                      <ArrowLeftIcon />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-lg"
                      disabled={i === photos.length - 1 || busyId === photo.id}
                      onClick={() => run(photo.id, () => movePhotoAction(photo.id, "later"))}
                      aria-label={`Move photo ${i + 1} later`}
                    >
                      <ArrowRightIcon />
                    </Button>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-9"
                      disabled={photo.is_cover || busyId === photo.id}
                      onClick={() => run(photo.id, () => setCoverPhotoAction(photo.id), "Cover photo updated.")}
                    >
                      <StarIcon /> {photo.is_cover ? "Cover" : "Make cover"}
                    </Button>
                    <ConfirmDialog
                      trigger={
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-9 text-destructive hover:text-destructive"
                          aria-label={`Delete photo ${i + 1}`}
                        >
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
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
