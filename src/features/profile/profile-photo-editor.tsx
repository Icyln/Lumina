"use client";

import { Camera, LoaderCircle, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { UserAvatar } from "@/components/layout/user-avatar";
import { uploadObject } from "@/lib/client-upload";

export function ProfilePhotoEditor({ name, avatarUrl }: { name: string; avatarUrl?: string | null }) {
  const router = useRouter();
  const imageRef = useRef<HTMLImageElement>(null);
  const [preview, setPreview] = useState("");
  const [zoom, setZoom] = useState(1);
  const [horizontal, setHorizontal] = useState(0);
  const [vertical, setVertical] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  function choose(file?: File) {
    setMessage("");
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setMessage("Choose a JPG, PNG, or WebP photo smaller than 2 MB.");
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
    setZoom(1);
    setHorizontal(0);
    setVertical(0);
  }

  async function upload() {
    const image = imageRef.current;
    if (!image || !image.naturalWidth || !image.naturalHeight) return;
    setBusy(true);
    setMessage("");
    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) {
      setBusy(false);
      return;
    }
    const scale = Math.max(size / image.naturalWidth, size / image.naturalHeight) * zoom;
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    const maxX = Math.max(0, (width - size) / 2);
    const maxY = Math.max(0, (height - size) / 2);
    const drawX = (size - width) / 2 + (horizontal / 100) * maxX;
    const drawY = (size - height) / 2 + (vertical / 100) * maxY;
    context.drawImage(image, drawX, drawY, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    if (!blob) {
      setBusy(false);
      setMessage("The crop could not be prepared.");
      return;
    }
    const uploaded = await uploadObject(new File([blob], "profile.jpg", { type: "image/jpeg" }), "PROFILE_PHOTO");
    const response = await fetch("/api/profile/photo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(uploaded),
    });
    const json = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setMessage(json.message || "The photo could not be saved.");
      return;
    }
    setPreview("");
    setMessage("Profile photo saved privately.");
    router.refresh();
  }

  async function remove() {
    if (!window.confirm("Remove your profile photo? Your initials will be shown instead.")) return;
    setBusy(true);
    const response = await fetch("/api/profile/photo", { method: "DELETE" });
    setBusy(false);
    if (response.ok) {
      setPreview("");
      setMessage("Profile photo removed.");
      router.refresh();
    }
  }

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="profile-photo-heading">
      <div className="flex items-start gap-4">
        <UserAvatar name={name} avatarUrl={avatarUrl} className="size-20 text-xl" />
        <div>
          <p className="eyebrow">Community profile photo</p>
          <h2 id="profile-photo-heading" className="mt-1 text-xl font-semibold">
            Choose how you appear in Lumina
          </h2>
          <p className="mt-2 text-xs leading-5 text-muted">
            Visible to other signed-in people when you participate in Community. JPG, PNG or WebP; maximum 2 MB.
          </p>
        </div>
      </div>
      {preview ? (
        <div className="mt-5 grid gap-5 sm:grid-cols-[220px_1fr]">
          <div className="mx-auto size-52 overflow-hidden rounded-full border-4 border-paper bg-parchment shadow-card">
            <img
              ref={imageRef}
              src={preview}
              alt="Profile crop preview"
              className="h-full w-full object-cover"
              style={{ transform: `translate(${horizontal / 2}%, ${vertical / 2}%) scale(${zoom})` }}
            />
          </div>
          <div className="space-y-4">
            <label className="block text-sm font-semibold">
              Zoom
              <input
                className="mt-2 w-full accent-[var(--brand)]"
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(event) => setZoom(Number(event.target.value))}
              />
            </label>
            <label className="block text-sm font-semibold">
              Move left or right
              <input
                className="mt-2 w-full accent-[var(--brand)]"
                type="range"
                min="-100"
                max="100"
                value={horizontal}
                onChange={(event) => setHorizontal(Number(event.target.value))}
              />
            </label>
            <label className="block text-sm font-semibold">
              Move up or down
              <input
                className="mt-2 w-full accent-[var(--brand)]"
                type="range"
                min="-100"
                max="100"
                value={vertical}
                onChange={(event) => setVertical(Number(event.target.value))}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button className="btn-primary" disabled={busy} onClick={() => void upload()}>
                {busy ? <LoaderCircle className="animate-spin" size={17} /> : <Upload size={17} />}Save crop
              </button>
              <button className="btn-secondary" disabled={busy} onClick={() => setPreview("")}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-5 flex flex-wrap gap-2">
          <label className="btn-primary cursor-pointer">
            <Camera size={17} />
            {avatarUrl ? "Replace photo" : "Upload photo"}
            <input
              type="file"
              className="sr-only"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => choose(event.target.files?.[0])}
            />
          </label>
          {avatarUrl ? (
            <button className="btn-secondary text-danger" disabled={busy} onClick={() => void remove()}>
              <Trash2 size={17} />
              Remove photo
            </button>
          ) : null}
        </div>
      )}
      {message ? (
        <p className="mt-4 text-sm text-muted" role="status">
          {message}
        </p>
      ) : null}
    </section>
  );
}
