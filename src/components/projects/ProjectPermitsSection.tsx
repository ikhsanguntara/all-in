"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileCheck2, Loader2, Plus } from "lucide-react";
import { upsertPermitAction } from "@/app/actions/permits";
import { Modal } from "@/components/shared/Modal";
import {
  PERMIT_STATUSES,
  PERMIT_STATUS_LABELS,
  PERMIT_TYPES,
  PERMIT_TYPE_LABELS,
  type PermitStatus,
  type PermitType,
} from "@/lib/constants";
import { formatDateId } from "@/lib/formatters";

export interface PermitRow {
  id: string;
  type: PermitType;
  title: string;
  status: PermitStatus;
  validUntil: string | null;
  notes: string | null;
}

export function ProjectPermitsSection({
  projectId,
  permits,
}: {
  projectId: string;
  permits: PermitRow[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showModal, setShowModal] = useState(false);
  const [type, setType] = useState<PermitType>("WORK_PERMIT");
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState<PermitStatus>("PENDING");
  const [validUntil, setValidUntil] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await upsertPermitAction({
        projectId,
        type,
        title,
        status,
        validUntil: validUntil || null,
      });
      if (!res.success) {
        setFeedback(res.error ?? "Gagal menambah izin mall.");
        return;
      }
      setTitle("");
      setValidUntil("");
      setShowModal(false);
      router.refresh();
    });
  }

  function handleQuickStatus(permit: PermitRow, nextStatus: PermitStatus) {
    startTransition(async () => {
      await upsertPermitAction({
        id: permit.id,
        projectId,
        type: permit.type,
        title: permit.title,
        status: nextStatus,
        validUntil: permit.validUntil,
        notes: permit.notes,
      });
      router.refresh();
    });
  }

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileCheck2 className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm font-semibold text-zinc-100">
            Checklist Izin & Administrasi Mall
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
        >
          <Plus className="h-3.5 w-3.5" />
          Tambah Izin
        </button>
      </div>

      {feedback && (
        <p className="text-xs text-red-400">{feedback}</p>
      )}

      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Tambah Izin / Administrasi Mall"
      >
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="space-y-1">
            <label className="block text-xs font-medium text-zinc-300">
              Jenis Izin
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as PermitType)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            >
              {PERMIT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {PERMIT_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-medium text-zinc-300">
              Judul / Nomor Dokumen
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nama dokumen / nomor izin..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-300">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PermitStatus)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              >
                {PERMIT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {PERMIT_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-300">
                Berlaku Hingga
              </label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="rounded-lg border border-zinc-700 px-3.5 py-2 text-xs text-zinc-300"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
            >
              {isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              Simpan Izin
            </button>
          </div>
        </form>
      </Modal>

      {permits.length === 0 ? (
        <p className="text-xs text-zinc-500">
          Belum ada checklist izin mall tercatat.
        </p>
      ) : (
        <div className="divide-y divide-zinc-800 rounded-lg border border-zinc-800 bg-zinc-950/50">
          {permits.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
            >
              <div>
                <span className="font-medium text-zinc-100">{p.title}</span>{" "}
                <span className="text-zinc-400">
                  ({PERMIT_TYPE_LABELS[p.type]})
                </span>
                {p.validUntil && (
                  <span className="ml-2 text-zinc-500">
                    s/d {formatDateId(p.validUntil)}
                  </span>
                )}
              </div>
              <select
                value={p.status}
                disabled={isPending}
                onChange={(e) =>
                  handleQuickStatus(p, e.target.value as PermitStatus)
                }
                className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-200"
              >
                {PERMIT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {PERMIT_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
