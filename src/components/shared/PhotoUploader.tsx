"use client";

import { useRef, useState } from "react";
import { Camera, Loader2, Upload } from "lucide-react";
import {
  ATTACHMENT_STAGE_LABELS,
  type AttachmentEntityType,
  type AttachmentStage,
} from "@/lib/constants";

export interface UploadedAttachment {
  id: string;
  projectId: string;
  entityType: AttachmentEntityType;
  entityId: string;
  stage: AttachmentStage;
  isClientVisible: boolean;
  caption: string | null;
  sizeBytes: number;
  createdAt: string;
}

interface PhotoUploaderProps {
  projectId: string;
  entityType: AttachmentEntityType;
  entityId: string;
  allowedStages: readonly AttachmentStage[];
  defaultStage?: AttachmentStage;
  buttonLabel?: string;
  compact?: boolean;
  onUploaded?: (attachment: UploadedAttachment) => void;
}

export function PhotoUploader({
  projectId,
  entityType,
  entityId,
  allowedStages,
  defaultStage,
  buttonLabel = "Ambil / Pilih Foto",
  compact = false,
  onUploaded,
}: PhotoUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [stage, setStage] = useState<AttachmentStage>(
    defaultStage ?? allowedStages[0]
  );
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setError(null);
    setUploading(true);

    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("projectId", projectId);
        fd.append("entityType", entityType);
        fd.append("entityId", entityId);
        fd.append("stage", stage);
        if (caption.trim()) {
          fd.append("caption", caption.trim());
        }
        fd.append("file", file);

        const res = await fetch("/api/uploads", {
          method: "POST",
          body: fd,
        });

        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || "Gagal mengunggah foto.");
        }

        if (onUploaded && json.attachment) {
          onUploaded(json.attachment as UploadedAttachment);
        }
      }
      setCaption("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengunggah foto ke server."
      );
    } finally {
      setUploading(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  return (
    <div className="space-y-2">
      {error && (
        <div
          role="alert"
          className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400"
        >
          {error}
        </div>
      )}

      <div
        className={`flex flex-wrap items-center gap-2 ${
          compact ? "" : "rounded-lg border border-zinc-800 bg-zinc-950/60 p-3"
        }`}
      >
        {allowedStages.length > 1 && (
          <select
            value={stage}
            onChange={(e) => setStage(e.target.value as AttachmentStage)}
            disabled={uploading}
            aria-label="Tahap foto"
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs text-zinc-100 focus:border-amber-500 focus:outline-none"
          >
            {allowedStages.map((s) => (
              <option key={s} value={s}>
                {ATTACHMENT_STAGE_LABELS[s]}
              </option>
            ))}
          </select>
        )}

        {!compact && (
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            disabled={uploading}
            placeholder="Keterangan foto (opsional)"
            className="min-w-[160px] flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none"
          />
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          multiple
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/25 disabled:opacity-50"
        >
          {uploading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Mengunggah...
            </>
          ) : compact ? (
            <>
              <Camera className="h-3.5 w-3.5" />
              {buttonLabel}
            </>
          ) : (
            <>
              <Upload className="h-3.5 w-3.5" />
              {buttonLabel}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
