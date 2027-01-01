"use client";
/* eslint-disable @next/next/no-img-element */

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Hammer,
  Loader2,
  Plus,
  RotateCcw,
  Truck,
} from "lucide-react";
import {
  copyWorkshopItemsAction,
  createWorkshopItemAction,
  markWorkshopShippedAction,
  reviewWorkshopItemAction,
  updateWorkshopProgressAction,
} from "@/app/actions/workshop";
import { Modal } from "@/components/shared/Modal";
import { paginateItems, Pagination } from "@/components/shared/Pagination";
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

export interface WorkshopReferenceProject {
  id: string;
  name: string;
  itemCount: number;
}

interface WorkshopPanelProps {
  projectId: string;
  userRole: UserRole;
  unitOptions?: string[];
  referenceProjects?: WorkshopReferenceProject[];
  items: WorkshopItemRow[];
  attachments: WorkshopAttachmentRow[];
}

export function WorkshopPanel({
  projectId,
  userRole,
  unitOptions = [],
  referenceProjects = [],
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
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [copySourceId, setCopySourceId] = useState(
    referenceProjects[0]?.id ?? ""
  );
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

  function handleCopyFromProject() {
    if (!copySourceId) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await copyWorkshopItemsAction({
        projectId,
        sourceProjectId: copySourceId,
      });
      if (!res.success || !res.data) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menyalin item workshop.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: `${res.data.copiedCount} item produksi workshop berhasil disalin dari proyek referensi.`,
      });
      router.refresh();
    });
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
          <h2 className="text-base font-semibold text-zinc-900">
            Produksi Barang Workshop / Millwork
          </h2>
          <p className="text-xs text-zinc-500">
            PM menentukan detail spesifikasi barang → Workshop update progres &
            foto hasil jadi → PM validasi Siap Kirim / Revisi.
          </p>
        </div>

        {canCreate && (
          <div className="flex flex-wrap items-center gap-2">
            {referenceProjects.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 p-1">
                <span className="px-2 text-[11px] font-medium text-zinc-500">
                  Salin Template:
                </span>
                <select
                  value={copySourceId}
                  onChange={(e) => setCopySourceId(e.target.value)}
                  className="rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
                >
                  {referenceProjects.map((rp) => (
                    <option key={rp.id} value={rp.id}>
                      {rp.name} ({rp.itemCount} item)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleCopyFromProject}
                  disabled={isPending || !copySourceId}
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100 disabled:opacity-60"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Salin
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setShowCreateModal(true);
                setFeedback(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 text-white px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-900"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Barang Workshop
            </button>
          </div>
        )}
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-10 text-center">
          <Hammer className="mx-auto mb-2 h-8 w-8 text-zinc-500" />
          <p className="text-sm font-medium text-zinc-800">
            Belum ada barang produksi workshop untuk proyek ini
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            PM / Owner dapat menambahkan daftar barang custom yang perlu
            diproduksi workshop.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-100 text-xs text-zinc-500">
                <tr>
                  <th className="w-12 px-4 py-3 text-center font-medium">No</th>
                  <th className="px-4 py-3 font-medium">Kode & Nama Barang</th>
                  <th className="px-4 py-3 font-medium">Spesifikasi</th>
                  <th className="px-4 py-3 font-medium">Qty</th>
                  <th className="px-4 py-3 font-medium">Progres</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Foto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {paginateItems(items, page, pageSize).map((item, idx) => {
                const photoCount = attachments.filter(
                  (a) => a.entityId === item.id
                ).length;

                return (
                  <tr
                    key={item.id}
                    onClick={() => openDetail(item)}
                    className="cursor-pointer hover:bg-zinc-100/70"
                  >
                    <td className="px-4 py-3 text-center text-xs text-zinc-500">
                      {(page - 1) * pageSize + idx + 1}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs font-semibold text-zinc-900">
                        {item.code}
                      </span>
                      <p className="font-medium text-zinc-900">{item.name}</p>
                      {item.targetDate && (
                        <p className="text-[11px] text-zinc-500">
                          Target: {formatDateId(item.targetDate)}
                        </p>
                      )}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-xs text-zinc-700">
                      <p className="line-clamp-2">{item.spec}</p>
                      {item.pmNote && (
                        <p className="mt-1 text-[11px] text-zinc-900">
                          Catatan PM: {item.pmNote}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-800">
                      {formatQty(item.qty)} {item.unit}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-16 overflow-hidden rounded-full bg-zinc-100">
                          <div
                            className="h-full bg-zinc-900"
                            style={{ width: `${item.progressPct}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-zinc-800">
                          {item.progressPct}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          item.status === "READY_TO_SHIP" ||
                          item.status === "SHIPPED"
                            ? "bg-emerald-50 text-emerald-700"
                            : item.status === "REVISION"
                              ? "bg-red-50 text-red-700"
                              : item.status === "QC_WORKSHOP"
                                ? "bg-zinc-200 text-zinc-900"
                                : "bg-zinc-100 text-zinc-700"
                        }`}
                      >
                        {WORKSHOP_ITEM_STATUS_LABELS[item.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-700">
                      {photoCount} foto
                    </td>
                  </tr>
                );
              })}
              </tbody>
            </table>
          </div>
          <Pagination
            totalItems={items.length}
            page={page}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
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
              <label className="block text-xs font-medium text-zinc-700">
                Kode Item
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="MW-001"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm uppercase text-zinc-900"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Target Selesai (Opsional)
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-zinc-700">
              Nama Barang / Fixture
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Mis. Wall Display Cabinet A1"
              className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-zinc-700">
              Detail Spesifikasi (Ukuran, Bahan, Finishing)
            </label>
            <textarea
              rows={3}
              required
              minLength={2}
              value={spec}
              onChange={(e) => setSpec(e.target.value)}
              placeholder="Mis. Plywood 18mm finishing HPL Taco TH-120 + LED strip 3000K, ukuran 240x120x45cm"
              className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Qty
              </label>
              <input
                type="number"
                min={0.01}
                step="0.01"
                required
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Satuan
              </label>
              {unitOptions.length > 0 ? (
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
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
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
                />
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-xs text-zinc-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 text-white px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-900"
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
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-2">
              <p className="text-xs font-semibold text-zinc-900">
                Spesifikasi Barang
              </p>
              <p className="text-sm text-zinc-800 whitespace-pre-line">
                {selectedItem.spec}
              </p>
              {selectedItem.pmNote && (
                <div className="mt-2 rounded-lg border border-red-200 bg-red-500/10 p-2.5 text-xs text-red-300">
                  Catatan Revisi PM: {selectedItem.pmNote}
                </div>
              )}
            </div>

            {canWorkshopUpdate &&
              selectedItem.status !== "READY_TO_SHIP" &&
              selectedItem.status !== "SHIPPED" && (
                <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-zinc-800">
                      Update Progres Workshop
                    </p>
                    <span className="font-mono text-sm font-bold text-zinc-900">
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
                    className="w-full accent-zinc-900"
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select
                      value={editStatus}
                      onChange={(e) =>
                        setEditStatus(e.target.value as WorkshopItemStatus)
                      }
                      className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900"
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
                      className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900"
                    />
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleWorkshopSubmit(false)}
                      className="rounded-lg border border-zinc-300 px-3.5 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-100"
                    >
                      Simpan Progres
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleWorkshopSubmit(true)}
                      className="rounded-lg bg-zinc-900 text-white px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-900"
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
                  <p className="text-xs font-semibold text-zinc-800">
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
              <div className="space-y-3 rounded-xl border border-zinc-300 bg-zinc-100/80 p-4">
                <p className="text-xs font-semibold text-zinc-900">
                  Validasi PM — Cek Foto & Spesifikasi Sebelum Kirim
                </p>
                <input
                  type="text"
                  value={pmNote}
                  onChange={(e) => setPmNote(e.target.value)}
                  placeholder="Catatan persetujuan atau alasan revisi (wajib jika revisi)..."
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-xs text-zinc-900"
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handlePmReview("REVISE")}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-300 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Kembalikan ke Workshop
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handlePmReview("APPROVE")}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-400"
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
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-400"
                >
                  <Truck className="h-3.5 w-3.5" />
                  Tandai Sudah Dikirim
                </button>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-semibold text-zinc-800">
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
                      className="overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50"
                    >
                      <img
                        src={`/api/files/${p.id}`}
                        alt={p.caption || ATTACHMENT_STAGE_LABELS[p.stage]}
                        className="h-28 w-full object-cover"
                        loading="lazy"
                      />
                      <div className="p-2">
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-900">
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
