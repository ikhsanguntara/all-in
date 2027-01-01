"use client";
/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import { ImageIcon } from "lucide-react";
import { Modal } from "@/components/shared/Modal";

export interface PreviewImageItem {
  id: string;
  src: string;
  caption?: string | null;
}

interface ImagePreviewModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  images: PreviewImageItem[];
  initialIndex?: number;
  footer?: React.ReactNode;
}

export function ImagePreviewModal({
  open,
  onClose,
  title,
  subtitle,
  images,
  initialIndex = 0,
  footer,
}: ImagePreviewModalProps) {
  const [activeIndex, setActiveIndex] = useState(initialIndex);

  if (!open) return null;

  const safeIdx =
    images.length > 0 ? Math.min(Math.max(0, activeIndex), images.length - 1) : 0;
  const current = images[safeIdx];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      size="3xl"
    >
      <div className="space-y-4">
        {current ? (
          <>
            <div className="flex items-center justify-center rounded-xl border border-zinc-200 bg-zinc-100 p-3">
              <img
                src={current.src}
                alt={current.caption || title}
                className="max-h-[65vh] w-auto rounded-lg object-contain"
              />
            </div>

            {current.caption && (
              <p className="text-center text-xs text-zinc-600">
                {current.caption}
              </p>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-zinc-50 py-16 text-center">
            <ImageIcon className="mb-2 h-10 w-10 text-zinc-300" />
            <p className="text-sm font-medium text-zinc-700">
              Belum ada foto untuk item ini
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Gunakan tombol di bawah untuk mengunggah foto material.
            </p>
          </div>
        )}

        {images.length > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-2 border-t border-zinc-200 pt-3">
            {images.map((img, idx) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`h-14 w-14 overflow-hidden rounded-lg border-2 transition ${
                  idx === safeIdx
                    ? "border-zinc-900"
                    : "border-zinc-200 opacity-70 hover:opacity-100"
                }`}
              >
                <img
                  src={img.src}
                  alt={img.caption || `${title} ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}

        {footer && (
          <div className="border-t border-zinc-200 pt-3">{footer}</div>
        )}
      </div>
    </Modal>
  );
}
