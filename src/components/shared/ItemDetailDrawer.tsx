"use client";
/* eslint-disable @next/next/no-img-element */

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, RotateCcw } from "lucide-react";
import {
  reviewTaskAction,
  updateTaskProgressAction,
} from "@/app/actions/tasks";
import { Modal } from "@/components/shared/Modal";
import { PhotoUploader } from "@/components/shared/PhotoUploader";
import {
  ATTACHMENT_STAGE_LABELS,
  FIELD_ROLES,
  MANAGER_ROLES,
  TASK_STATUS_LABELS,
  type AttachmentStage,
  type TaskStatus,
  type UserRole,
} from "@/lib/constants";
import { formatDateId } from "@/lib/formatters";

export interface DrawerTaskItem {
  id: string;
  orderNo: number;
  categoryCode: string | null;
  categoryName: string;
  subCategoryName: string | null;
  title: string;
  notes: string | null;
  weight: number | null;
  startDate: string;
  endDate: string;
  status: TaskStatus;
  progressPct: number;
  workerName: string | null;
}

export interface DrawerAttachment {
  id: string;
  entityId: string;
  stage: AttachmentStage;
  caption: string | null;
  createdAt: string;
}

interface ItemDetailDrawerProps {
  projectId: string;
  userRole: UserRole;
  task: DrawerTaskItem | null;
  attachments: DrawerAttachment[];
  onClose: () => void;
}

export function ItemDetailDrawer({
  projectId,
  userRole,
  task,
  attachments,
  onClose,
}: ItemDetailDrawerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [progressPct, setProgressPct] = useState<number>(
    task?.progressPct ?? 0
  );
  const [note, setNote] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  if (!task) return null;

  const taskPhotos = attachments.filter((a) => a.entityId === task.id);
  const canUpdate = FIELD_ROLES.includes(userRole);
  const canReview =
    MANAGER_ROLES.includes(userRole) && task.status === "REVIEW";

  function handleSaveProgress(e: React.FormEvent) {
    e.preventDefault();
    if (!task) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await updateTaskProgressAction({
        projectId,
        taskId: task.id,
        progressPct,
        note: note || null,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menyimpan progres tugas.",
        });
        return;
      }
      setNote("");
      setFeedback({
        type: "success",
        message: "Progres tugas berhasil diperbarui.",
      });
      router.refresh();
    });
  }

  function handleReview(decision: "APPROVE" | "REVISE") {
    if (!task) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await reviewTaskAction({
        projectId,
        taskId: task.id,
        decision,
        note: reviewNote || null,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal memproses review.",
        });
        return;
      }
      setReviewNote("");
      setFeedback({
        type: "success",
        message:
          decision === "APPROVE"
            ? "Tugas disetujui (DONE)."
            : "Tugas dikembalikan untuk revisi (IN_PROGRESS).",
      });
      router.refresh();
    });
  }

  const subtitle = `${task.categoryCode ? `${task.categoryCode} · ` : ""}${task.categoryName}${task.subCategoryName ? ` / ${task.subCategoryName}` : ""} · ${formatDateId(task.startDate)} – ${formatDateId(task.endDate)} · ${TASK_STATUS_LABELS[task.status]}${task.weight !== null ? ` · Bobot ${task.weight}%` : ""}`;

  return (
    <Modal
      open={Boolean(task)}
      onClose={onClose}
      title={task.title}
      subtitle={subtitle}
      size="2xl"
    >
      <div className="space-y-5 text-zinc-100">
        {feedback && (
          <div
            role="status"
            className={`rounded-lg border px-3.5 py-2.5 text-xs ${
              feedback.type === "success"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border-red-500/30 bg-red-500/10 text-red-400"
            }`}
          >
            {feedback.message}
          </div>
        )}

        {canUpdate && (
          <form
            onSubmit={handleSaveProgress}
            className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4"
          >
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-200">
                Update Progres Lapangan
              </label>
              <span className="font-mono text-sm font-bold text-amber-400">
                {progressPct}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={progressPct}
              onChange={(e) => setProgressPct(Number(e.target.value))}
              className="w-full accent-amber-500"
            />
            <div className="flex flex-wrap gap-1.5">
              {[0, 25, 50, 75, 100].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setProgressPct(val)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                    progressPct === val
                      ? "bg-amber-500 text-zinc-950"
                      : "bg-zinc-800 text-zinc-300"
                  }`}
                >
                  {val}%
                </button>
              ))}
            </div>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Catatan progres / kendala lapangan..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100"
            />
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-60"
            >
              {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Simpan Progres
            </button>
          </form>
        )}

        {canUpdate && (
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-zinc-200">
              Upload Foto Progres Item
            </p>
            <PhotoUploader
              projectId={projectId}
              entityType="TASK_PROGRESS"
              entityId={task.id}
              allowedStages={["BEFORE", "PROGRESS", "AFTER", "ISSUE"]}
              defaultStage="PROGRESS"
              onUploaded={() => router.refresh()}
            />
          </div>
        )}

        {canReview && (
          <div className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
            <p className="text-xs font-semibold text-amber-300">
              Review Owner / PM (Bandingkan Foto BEFORE vs AFTER)
            </p>
            <input
              type="text"
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              placeholder="Catatan persetujuan atau revisi..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleReview("REVISE")}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-500/40 px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-500/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Minta Revisi
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleReview("APPROVE")}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
              >
                <Check className="h-3.5 w-3.5" />
                Setujui (Done)
              </button>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <p className="text-xs font-semibold text-zinc-200">
            Riwayat Foto Tugas ({taskPhotos.length})
          </p>
          {taskPhotos.length === 0 ? (
            <p className="text-xs text-zinc-500">
              Belum ada foto untuk item pekerjaan ini.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {taskPhotos.map((p) => (
                <a
                  key={p.id}
                  href={`/api/files/${p.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="group overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950/60"
                >
                  <img
                    src={`/api/files/${p.id}`}
                    alt={p.caption || ATTACHMENT_STAGE_LABELS[p.stage]}
                    className="h-28 w-full object-cover"
                    loading="lazy"
                  />
                  <div className="p-2">
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                      {ATTACHMENT_STAGE_LABELS[p.stage]}
                    </span>
                    {p.caption && (
                      <p className="mt-1 truncate text-[11px] text-zinc-300">
                        {p.caption}
                      </p>
                    )}
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
