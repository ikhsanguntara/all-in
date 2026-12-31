"use client";
/* eslint-disable @next/next/no-img-element */

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Hammer,
  Loader2,
  Plus,
  RotateCcw,
  Truck,
} from "lucide-react";
import {
  createWorkshopItemAction,
  markWorkshopShippedAction,
  reviewWorkshopItemAction,
  updateWorkshopProgressAction,
} from "@/app/actions/workshop";
import { Modal } from "@/components/shared/Modal";
import { PhotoUploader } from "@/components/shared/PhotoUploader";
import {
  ATTACHMENT_STAGE_LABELS,
  MANAGER_ROLES,
  WAREHOUSE_ROLES,
  WORKSHOP_ITEM_STATUS_LABELS,
  WORKSHOP_ROLES,
  type AttachmentStage,
  type UserRole,
  type WorkshopItemStatus,
} from "@/lib/constants";
import { formatDateId, formatQty } from "@/lib/formatters";

export interface WorkshopItemRow {
  id: string;
  code: string;
  name: string;
  spec: string;
  qty: number;
  unit: string;
  targetDate: string | null;
  progressPct: number;
  status: WorkshopItemStatus;
  pmNote: string | null;
  workshopNote: string | null;
}

export interface WorkshopAttachmentRow {
  id: string;
  entityId: string;
  stage: AttachmentStage;
  caption: string | null;
}

interface WorkshopPanelProps {
  projectId: string;
  userRole: UserRole;
  unitOptions?: string[];
  items: WorkshopItemRow[];
  attachments: WorkshopAttachmentRow[];
}

export function WorkshopPanel({
  projectId,
  userRole,
  unitOptions = [],
  items,
  attachments,
}: WorkshopPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const canCreate = MANAGER_ROLES.includes(userRole);
  const canWorkshopUpdate = WORKSHOP_ROLES.includes(userRole);
  const canPmReview = MANAGER_ROLES.includes(userRole);
  const canShip = WAREHOUSE_ROLES.includes(userRole);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [spec, setSpec] = useState("");
  const [qty, setQty] = useState("1");
  const [unit, setUnit] = useState("unit");
  const [targetDate, setTargetDate] = useState("");

  const [selectedItem, setSelectedItem] = useState<WorkshopItemRow | null>(
    null
  );
  const [editProgress, setEditProgress] = useState(0);
  const [editStatus, setEditStatus] =
    useState<WorkshopItemStatus>("IN_PRODUCTION");
  const [workshopNote, setWorkshopNote] = useState("");
  const [pmNote, setPmNote] = useState("");

  function openDetail(item: WorkshopItemRow) {
    setSelectedItem(item);
    setEditProgress(item.progressPct);
    setEditStatus(
      item.status === "REVISION" ? "IN_PRODUCTION" : item.status
    );
    setWorkshopNote(item.workshopNote ?? "");
    setPmNote(item.pmNote ?? "");
    setFeedback(null);
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createWorkshopItemAction({
        projectId,
        code,
        name,
        spec,
        qty,
        unit,
        targetDate: targetDate || null,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menambah barang workshop.",
        });
        return;
      }
      setCode("");
      setName("");
      setSpec("");
      setQty("1");
      setTargetDate("");
      setShowCreateModal(false);
      setFeedback({
        type: "success",
        message: "Barang produksi workshop berhasil ditambahkan.",
      });
      router.refresh();
    });
  }

  function handleWorkshopSubmit(submitForQc: boolean) {
    if (!selectedItem) return;
    setFeedback(null);
    startTransition(async () => {
      const targetStatus = submitForQc ? "QC_WORKSHOP" : editStatus;
      const res = await updateWorkshopProgressAction({
        projectId,
        itemId: selectedItem.id,
        progressPct: submitForQc ? 100 : editProgress,
        status: targetStatus,
        workshopNote,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal memperbarui progres workshop.",
        });
        return;
      }
      setSelectedItem(null);
      setFeedback({
        type: "success",
        message: submitForQc
          ? "Barang diajukan untuk validasi PM."
          : "Progres workshop berhasil disimpan.",
      });
      router.refresh();
    });
  }

  function handlePmReview(decision: "APPROVE" | "REVISE") {
    if (!selectedItem) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await reviewWorkshopItemAction({
        projectId,
        itemId: selectedItem.id,
        decision,
        pmNote,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal memproses validasi PM.",
        });
        return;
      }
      setSelectedItem(null);
      setFeedback({
        type: "success",
        message:
          decision === "APPROVE"
            ? "Barang disetujui dan berstatus Siap Kirim."
            : "Barang dikembalikan ke workshop untuk revisi.",
      });
      router.refresh();
    });
  }

  function handleShip(itemId: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await markWorkshopShippedAction({ projectId, itemId });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menandai dikirim.",
        });
        return;
      }
      setSelectedItem(null);
      setFeedback({
        type: "success",
        message: "Barang workshop ditandai Sudah Dikirim.",
      });
      router.refresh();
    });
  }

  const selectedPhotos = selectedItem
    ? attachments.filter((a) => a.entityId === selectedItem.id)
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">
            Produksi Barang Workshop / Millwork
          </h2>
          <p className="text-xs text-zinc-400">
            PM menentukan detail spesifikasi barang → Workshop update progres &
            foto hasil jadi → PM validasi Siap Kirim / Revisi.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => {
              setShowCreateModal(true);
              setFeedback(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Barang Workshop
          </button>
        )}
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : "border-red-500/30 bg-red-500/10 text-red-400"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 p-10 text-center">
          <Hammer className="mx-auto mb-2 h-8 w-8 text-zinc-500" />
          <p className="text-sm font-medium text-zinc-200">
            Belum ada barang produksi workshop untuk proyek ini
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            PM / Owner dapat menambahkan daftar barang custom yang perlu
            diproduksi workshop.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900/40">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-zinc-900/80 text-xs text-zinc-400">
              <tr>
                <th className="px-4 py-3 font-medium">Kode & Nama Barang</th>
                <th className="px-4 py-3 font-medium">Spesifikasi</th>
                <th className="px-4 py-3 font-medium">Qty</th>
                <th className="px-4 py-3 font-medium">Progres</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Foto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {items.map((item) => {
                const photoCount = attachments.filter(
                  (a) => a.entityId === item.id
                ).length;

                return (
                  <tr
                    key={item.id}
                    onClick={() => openDetail(item)}
                    className="cursor-pointer hover:bg-zinc-900/70"
                  >
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs font-semibold text-amber-300">
                        {item.code}
                      </span>
                      <p className="font-medium text-zinc-100">{item.name}</p>
                      {item.targetDate && (
                        <p className="text-[11px] text-zinc-400">
                          Target: {formatDateId(item.targetDate)}
                        </p>
                      )}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-xs text-zinc-300">
                      <p className="line-clamp-2">{item.spec}</p>
                      {item.pmNote && (
                        <p className="mt-1 text-[11px] text-amber-300">
                          Catatan PM: {item.pmNote}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-200">
                      {formatQty(item.qty)} {item.unit}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-16 overflow-hidden rounded-full bg-zinc-800">
                          <div
                            className="h-full bg-amber-500"
                            style={{ width: `${item.progressPct}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-zinc-200">
                          {item.progressPct}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          item.status === "READY_TO_SHIP" ||
                          item.status === "SHIPPED"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : item.status === "REVISION"
                              ? "bg-red-500/15 text-red-400"
                              : item.status === "QC_WORKSHOP"
                                ? "bg-amber-500/15 text-amber-300"
                                : "bg-zinc-800 text-zinc-300"
                        }`}
                      >
                        {WORKSHOP_ITEM_STATUS_LABELS[item.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-300">
                      {photoCount} foto
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Tambah Barang Workshop */}
      <Modal
        open={showCreateModal && canCreate}
        onClose={() => setShowCreateModal(false)}
        title="Tambah Barang Produksi Workshop"
        subtitle="Masukkan detail spesifikasi barang yang harus dibuat oleh tim workshop."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-300">
                Kode Item
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="MW-001"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm uppercase text-zinc-100"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-300">
                Target Selesai (Opsional)
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-zinc-300">
              Nama Barang / Fixture
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Mis. Wall Display Cabinet A1"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-zinc-300">
              Detail Spesifikasi (Ukuran, Bahan, Finishing)
            </label>
            <textarea
              rows={3}
              required
              minLength={2}
              value={spec}
              onChange={(e) => setSpec(e.target.value)}
              placeholder="Mis. Plywood 18mm finishing HPL Taco TH-120 + LED strip 3000K, ukuran 240x120x45cm"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-300">
                Qty
              </label>
              <input
                type="number"
                min={0.01}
                step="0.01"
                required
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-300">
                Satuan
              </label>
              {unitOptions.length > 0 ? (
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                >
                  {unitOptions.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  required
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                />
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="rounded-lg border border-zinc-700 px-4 py-2 text-xs text-zinc-300"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
            >
              {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Simpan Barang
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Detail, Progres Workshop & Validasi PM */}
      <Modal
        open={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        title={
          selectedItem ? `${selectedItem.code} — ${selectedItem.name}` : ""
        }
        subtitle={
          selectedItem
            ? `Status: ${WORKSHOP_ITEM_STATUS_LABELS[selectedItem.status]} · Qty: ${formatQty(selectedItem.qty)} ${selectedItem.unit}`
            : undefined
        }
        size="2xl"
      >
        {selectedItem && (
          <div className="space-y-5">
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 space-y-2">
              <p className="text-xs font-semibold text-amber-300">
                Spesifikasi Barang
              </p>
              <p className="text-sm text-zinc-200 whitespace-pre-line">
                {selectedItem.spec}
              </p>
              {selectedItem.pmNote && (
                <div className="mt-2 rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-300">
                  Catatan Revisi PM: {selectedItem.pmNote}
                </div>
              )}
            </div>

            {canWorkshopUpdate &&
              selectedItem.status !== "READY_TO_SHIP" &&
              selectedItem.status !== "SHIPPED" && (
                <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-zinc-200">
                      Update Progres Workshop
                    </p>
                    <span className="font-mono text-sm font-bold text-amber-400">
                      {editProgress}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={editProgress}
                    onChange={(e) => setEditProgress(Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select
                      value={editStatus}
                      onChange={(e) =>
                        setEditStatus(e.target.value as WorkshopItemStatus)
                      }
                      className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100"
                    >
                      <option value="SHOP_DRAWING">Shop Drawing</option>
                      <option value="IN_PRODUCTION">Produksi</option>
                      <option value="FINISHING">Finishing</option>
                    </select>
                    <input
                      type="text"
                      value={workshopNote}
                      onChange={(e) => setWorkshopNote(e.target.value)}
                      placeholder="Catatan tim workshop..."
                      className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100"
                    />
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleWorkshopSubmit(false)}
                      className="rounded-lg border border-zinc-700 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                    >
                      Simpan Progres
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleWorkshopSubmit(true)}
                      className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
                    >
                      Selesai & Ajukan Validasi PM
                    </button>
                  </div>
                </div>
              )}

            {canWorkshopUpdate &&
              selectedItem.status !== "READY_TO_SHIP" &&
              selectedItem.status !== "SHIPPED" && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-zinc-200">
                    Upload Foto Hasil Produksi / Finishing
                  </p>
                  <PhotoUploader
                    projectId={projectId}
                    entityType="WORKSHOP_ITEM"
                    entityId={selectedItem.id}
                    allowedStages={["AFTER", "PROGRESS", "ISSUE"]}
                    defaultStage="AFTER"
                    onUploaded={() => router.refresh()}
                  />
                </div>
              )}

            {canPmReview && selectedItem.status === "QC_WORKSHOP" && (
              <div className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
                <p className="text-xs font-semibold text-amber-300">
                  Validasi PM — Cek Foto & Spesifikasi Sebelum Kirim
                </p>
                <input
                  type="text"
                  value={pmNote}
                  onChange={(e) => setPmNote(e.target.value)}
                  placeholder="Catatan persetujuan atau alasan revisi (wajib jika revisi)..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100"
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handlePmReview("REVISE")}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-500/40 px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-500/10"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Kembalikan ke Workshop
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handlePmReview("APPROVE")}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Oke, Siap Kirim
                  </button>
                </div>
              </div>
            )}

            {canShip && selectedItem.status === "READY_TO_SHIP" && (
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleShip(selectedItem.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                >
                  <Truck className="h-3.5 w-3.5" />
                  Tandai Sudah Dikirim
                </button>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-semibold text-zinc-200">
                Foto Hasil Produksi ({selectedPhotos.length})
              </p>
              {selectedPhotos.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  Belum ada foto untuk barang workshop ini.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {selectedPhotos.map((p) => (
                    <a
                      key={p.id}
                      href={`/api/files/${p.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950/60"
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
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
