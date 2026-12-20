"use client";

import { useRef } from "react";
import { Camera, ImagePlus, X } from "lucide-react";

/** Shrinks a phone photo (often 4-8 MB) to a 640px JPEG of about 60-120 KB before upload. */
export async function compressImage(file: File, max = 640): Promise<File> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("This file is not a picture."));
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (!blob) throw new Error("Could not read this picture.");
    return new File([blob], "photo.jpg", { type: "image/jpeg" });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Round preview with "Camera" (opens the phone camera) and "Gallery" buttons. */
export function PhotoPicker({
  preview,
  onPick,
  onClear,
  busy,
}: {
  preview: string | null;
  onPick: (file: File) => void;
  onClear?: () => void;
  busy?: boolean;
}) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const handle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) onPick(f);
  };
  return (
    <div className="flex items-center gap-4">
      <div className="relative">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Member photo" className="size-24 rounded-full object-cover ring-4 ring-white" />
        ) : (
          <span className="flex size-24 items-center justify-center rounded-full bg-white text-slate-300 ring-1 ring-navy/10">
            <Camera size={30} />
          </span>
        )}
        {preview && onClear && (
          <button type="button" onClick={onClear} aria-label="Remove photo" className="absolute -right-1 -top-1 flex size-7 items-center justify-center rounded-full bg-white text-slate-500 shadow ring-1 ring-navy/10 hover:text-rose-600">
            <X size={14} />
          </button>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <button type="button" disabled={busy} onClick={() => camera.current?.click()} className="inline-flex h-9 items-center gap-2 rounded-xl bg-white px-3 text-xs font-semibold text-navy ring-1 ring-navy/10 hover:ring-navy/25 disabled:opacity-50">
          <Camera size={15} /> Camera
        </button>
        <button type="button" disabled={busy} onClick={() => gallery.current?.click()} className="inline-flex h-9 items-center gap-2 rounded-xl bg-white px-3 text-xs font-semibold text-navy ring-1 ring-navy/10 hover:ring-navy/25 disabled:opacity-50">
          <ImagePlus size={15} /> Gallery
        </button>
        <input ref={camera} type="file" accept="image/*" capture="user" className="hidden" onChange={handle} aria-label="Take photo" />
        <input ref={gallery} type="file" accept="image/*" className="hidden" onChange={handle} aria-label="Choose photo" />
      </div>
    </div>
  );
}
