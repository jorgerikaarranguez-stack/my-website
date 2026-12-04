"use client";

import { SpinnerIcon, TrashIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { InitialsAvatar } from "@/components/shared/initials-avatar";
import { Button } from "@/components/ui/button";
import { AVATAR_BUCKET } from "@/lib/photos";
import { prepareImage, PrepareImageError } from "@/lib/prepare-image";
import { createClient } from "@/lib/supabase/client";
import { removeAvatarAction, setAvatarAction } from "@/server/actions/avatar";

/**
 * Profile picture card for admins and landlords: shows the current picture
 * (or initials), lets the person upload a new one or remove it. Photos straight
 * from a phone are fine: they are shrunk to 512px in the browser first.
 */
export function AvatarUploader({ userId, name, src }: { userId: string; name: string; src: string | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(src);
  const [busy, setBusy] = useState(false);
  const [removing, startRemove] = useTransition();

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const prepared = await prepareImage(file, { maxEdge: 512, targetBytes: 200 * 1024 });
      const path = `${userId}/${crypto.randomUUID()}.${prepared.ext}`;
      const { error } = await createClient()
        .storage.from(AVATAR_BUCKET)
        .upload(path, prepared.blob, { contentType: prepared.type, cacheControl: "31536000", upsert: false });
      if (error) throw new Error("The picture could not be uploaded. Check your connection and try again.");
      const result = await setAvatarAction(path);
      if (!result.ok) throw new Error(result.error);
      setPreview(URL.createObjectURL(prepared.blob));
      toast.success("Profile picture updated.");
    } catch (error) {
      toast.error(error instanceof PrepareImageError || error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  const remove = () =>
    startRemove(async () => {
      const result = await removeAvatarAction();
      if (result.ok) {
        setPreview(null);
        toast.success("Profile picture removed.");
      } else toast.error(result.error);
    });

  return (
    <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
      <InitialsAvatar name={name} src={preview} className="size-24 text-2xl ring-4 ring-olive-muted" />
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          A square photo of your face or your boarding house works best. JPG, PNG, WebP or a photo straight from your
          phone.
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
            id="avatar-upload"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            className="peer sr-only"
            onChange={(e) => upload(e.target.files?.[0])}
            disabled={busy || removing}
          />
          <Button asChild size="sm" aria-disabled={busy || removing}>
            <label htmlFor="avatar-upload" className="cursor-pointer peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50">
              {busy ? <SpinnerIcon className="animate-spin" /> : <UploadSimpleIcon />}
              {busy ? "Uploading…" : preview ? "Change photo" : "Upload photo"}
            </label>
          </Button>
          {preview && (
            <Button type="button" variant="outline" size="sm" onClick={remove} disabled={busy || removing}>
              <TrashIcon /> Remove
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
