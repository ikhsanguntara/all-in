"use client";
/* eslint-disable @next/next/no-img-element */

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Images } from "lucide-react";
import { toggleAttachmentClientVisibleAction } from "@/app/actions/tasks";
import { paginateItems, Pagination } from "@/components/shared/Pagination";
import {
  ATTACHMENT_STAGES,
  ATTACHMENT_STAGE_LABELS,
  MANAGER_ROLES,
  type AttachmentStage,
  type UserRole,
} from "@/lib/constants";
import { formatDateTimeId } from "@/lib/formatters";

export interface GalleryPhotoRow {
  id: string;
  entityType: string;
  stage: AttachmentStage;
  isClientVisible: boolean;
  caption: string | null;
  uploadedByName: string;
  createdAt: string;
}

interface ProjectPhotosPanelProps {
  projectId: string;
  userRole: UserRole;
  photos: GalleryPhotoRow[];
}

export function ProjectPhotosPanel({
  projectId,
  userRole,
  photos,
}: ProjectPhotosPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [stageFilter, setStageFilter] = useState<"ALL" | AttachmentStage>(
    "ALL"
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  const filtered = useMemo(() => {
    if (stageFilter === "ALL") return photos;
    return photos.filter((p) => p.stage === stageFilter);
  }, [photos, stageFilter]);

  function handleToggleVisible(photo: GalleryPhotoRow) {
    startTransition(async () => {
      await toggleAttachmentClientVisibleAction({
        projectId,
        attachmentId: photo.id,
        isClientVisible: !photo.isClientVisible,
      });
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => {
            setStageFilter("ALL");
            setPage(1);
          }}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
            stageFilter === "ALL"
              ? "bg-zinc-900 text-white"
              : "border border-zinc-200 bg-white text-zinc-700"
          }`}
        >
          Semua ({photos.length})
        </button>
        {ATTACHMENT_STAGES.map((st) => {
          const count = photos.filter((p) => p.stage === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStageFilter(st);
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                stageFilter === st
                  ? "bg-zinc-900 text-white"
                  : "border border-zinc-200 bg-white text-zinc-700"
              }`}
            >
              {ATTACHMENT_STAGE_LABELS[st]} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-10 text-center">
          <Images className="mx-auto mb-2 h-8 w-8 text-zinc-500" />
          <p className="text-sm font-medium text-zinc-800">
            Belum ada foto dokumentasi pada filter ini
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Foto dari Surat Jalan (Kirim / Terima) dan Progres Lapangan akan
            otomatis terkumpul di galeri proyek ini.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {paginateItems(filtered, page, pageSize).map((photo) => (
            <div
              key={photo.id}
              className="overflow-hidden rounded-xl border border-zinc-200 bg-white"
            >
              <a
                href={`/api/files/${photo.id}`}
                target="_blank"
                rel="noreferrer"
              >
                <img
                  src={`/api/files/${photo.id}`}
                  alt={photo.caption || ATTACHMENT_STAGE_LABELS[photo.stage]}
                  className="h-48 w-full object-cover"
                  loading="lazy"
                />
              </a>
              <div className="space-y-2 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-zinc-900">
                    {ATTACHMENT_STAGE_LABELS[photo.stage]}
                  </span>
                  {MANAGER_ROLES.includes(userRole) && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleToggleVisible(photo)}
                      title="Toggle visibilitas laporan klien/brand"
                      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] ${
                        photo.isClientVisible
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-zinc-100 text-zinc-500"
                      }`}
                    >
                      {photo.isClientVisible ? (
                        <>
                          <Eye className="h-3 w-3" /> Klien
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3 w-3" /> Internal
                        </>
                      )}
                    </button>
                  )}
                </div>
                {photo.caption && (
                  <p className="text-xs text-zinc-800">{photo.caption}</p>
                )}
                <p className="text-[11px] text-zinc-500">
                  {photo.uploadedByName} · {formatDateTimeId(photo.createdAt)}
                </p>
              </div>
            </div>
          ))}
          </div>
          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
            <Pagination
              totalItems={filtered.length}
              page={page}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[12, 24, 48]}
            />
          </div>
        </div>
      )}
    </div>
  );
}
