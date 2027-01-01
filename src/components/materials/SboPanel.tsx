"use client";
/* eslint-disable @next/next/no-img-element */

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ImageIcon,
  Loader2,
  PackageOpen,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  createSboItemAction,
  deleteSboItemAction,
  updateSboItemAction,
} from "@/app/actions/sbo";
import { Modal } from "@/components/shared/Modal";
import { paginateItems, Pagination } from "@/components/shared/Pagination";
import { PhotoUploader } from "@/components/shared/PhotoUploader";
import {
  MANAGER_ROLES,
  SBO_ITEM_CONDITIONS,
  SBO_ITEM_CONDITION_LABELS,
  type SboItemCondition,
  type UserRole,
} from "@/lib/constants";
import { formatDateId, formatQty } from "@/lib/formatters";

export interface SboItemRow {
  id: string;
  itemName: string;
  qty: number;
  receivedQty: number;
  unit: string;
  clientDoNumber: string | null;
  receivedDate: string | null;
  condition: SboItemCondition;
  note: string | null;
}

export interface SboAttachmentRow {
  id: string;
  entityId: string;
  caption: string | null;
}

interface SboPanelProps {
  projectId: string;
  userRole: UserRole;
  unitOptions: string[];
  items: SboItemRow[];
  attachments: SboAttachmentRow[];
}

const CONDITION_BADGE: Record<SboItemCondition, string> = {
  NOT_RECEIVED: "bg-zinc-100 text-zinc-700 border-zinc-300",
  OK: "bg-emerald-500/10 text-emerald-700 border-emerald-200",
  DAMAGED: "bg-red-500/10 text-red-700 border-red-200",
  PARTIAL: "bg-amber-500/10 text-amber-700 border-amber-200",
};

export function SboPanel({
  projectId,
  userRole,
  unitOptions,
  items,
  attachments,
}: SboPanelProps) {
  const router = useRouter();
  const isManager = MANAGER_ROLES.includes(userRole);
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [photoItemId, setPhotoItemId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<SboItemRow | null>(null);
  const [editItemName, setEditItemName] = useState("");
  const [editQty, setEditQty] = useState("1");
  const [editReceivedQty, setEditReceivedQty] = useState("0");
  const [editUnit, setEditUnit] = useState("pcs");
  const [editDoNumber, setEditDoNumber] = useState("");
  const [editReceivedDate, setEditReceivedDate] = useState("");
  const [editCondition, setEditCondition] =
    useState<SboItemCondition>("NOT_RECEIVED");
  const [editNote, setEditNote] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [itemName, setItemName] = useState("");
  const [qty, setQty] = useState("1");
  const [receivedQty, setReceivedQty] = useState("0");
  const [unit, setUnit] = useState(unitOptions[0] ?? "pcs");
  const [clientDoNumber, setClientDoNumber] = useState("");
  const [receivedDate, setReceivedDate] = useState("");
  const [condition, setCondition] = useState<SboItemCondition>("NOT_RECEIVED");
  const [note, setNote] = useState("");

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createSboItemAction({
        projectId,
        itemName,
        qty,
        receivedQty,
        unit,
        clientDoNumber,
        receivedDate: receivedDate || null,
        condition,
        note,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menambah item Supply by Owner.",
        });
        return;
      }
      setItemName("");
      setQty("1");
      setReceivedQty("0");
      setClientDoNumber("");
      setReceivedDate("");
      setCondition("NOT_RECEIVED");
      setNote("");
      setShowCreateModal(false);
      setFeedback({
        type: "success",
        message: "Material Supply by Owner berhasil ditambahkan.",
      });
      router.refresh();
    });
  }

  function openEditModal(item: SboItemRow) {
    setFeedback(null);
    setEditingItem(item);
    setEditItemName(item.itemName);
    setEditQty(String(item.qty));
    setEditReceivedQty(String(item.receivedQty));
    setEditUnit(item.unit);
    setEditDoNumber(item.clientDoNumber ?? "");
    setEditReceivedDate(item.receivedDate ? item.receivedDate.slice(0, 10) : "");
    setEditCondition(item.condition);
    setEditNote(item.note ?? "");
  }

  function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editingItem) return;
    setFeedback(null);
    const targetId = editingItem.id;
    startTransition(async () => {
      const res = await updateSboItemAction({
        projectId,
        sboItemId: targetId,
        itemName: editItemName,
        qty: editQty,
        receivedQty: editReceivedQty,
        unit: editUnit,
        clientDoNumber: editDoNumber || null,
        receivedDate: editReceivedDate || null,
        condition: editCondition,
        note: editNote || null,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal memperbarui item Supply by Owner.",
        });
        return;
      }
      setEditingItem(null);
      setFeedback({
        type: "success",
        message: "Item Supply by Owner berhasil diperbarui.",
      });
      router.refresh();
    });
  }

  function handleConditionChange(
    item: SboItemRow,
    nextCondition: SboItemCondition
  ) {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateSboItemAction({
        projectId,
        sboItemId: item.id,
        condition: nextCondition,
        clientDoNumber: item.clientDoNumber,
        note: item.note,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal memperbarui kondisi barang.",
        });
        return;
      }
      router.refresh();
    });
  }

  function handleDelete(sboItemId: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteSboItemAction({ projectId, sboItemId });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menghapus item SBO.",
        });
        return;
      }
      router.refresh();
    });
  }

  return (
    <section className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-zinc-900">
            Supply by Owner (SBO) — Keramik, Logo, Backwall, Lampu, dll.
          </h2>
          <p className="text-xs text-zinc-500">
            PM mencatat daftar material titipan/pasokan owner beserta nomor & foto
            bukti DO dari client serta kondisi barang.
          </p>
        </div>
        {isManager && (
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Item SBO
          </button>
        )}
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-500/10 text-emerald-700"
              : "border-red-200 bg-red-500/10 text-red-600"
          }`}
        >
          {feedback.message}
        </div>
      )}

      <Modal
        open={showCreateModal && isManager}
        onClose={() => {
          setShowCreateModal(false);
          setFeedback(null);
        }}
        title="Tambah Material Supply by Owner"
        subtitle="Catat material titipan/pasokan dari owner beserta nomor DO client dan kondisi barang."
        size="2xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {feedback?.type === "error" && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {feedback.message}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700">
                Nama Item
              </label>
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="Nama item (Keramik / Logo / Lampu)"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Qty Rencana &amp; Satuan
              </label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={0.01}
                  step="0.01"
                  required
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  placeholder="Qty"
                  className="w-24 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                />
                <input
                  type="text"
                  required
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="Satuan"
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Qty Sudah Diterima (Opsional)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={receivedQty}
                onChange={(e) => setReceivedQty(e.target.value)}
                placeholder="0 jika belum datang"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                No. DO Client
              </label>
              <input
                type="text"
                value={clientDoNumber}
                onChange={(e) => setClientDoNumber(e.target.value)}
                placeholder="No. DO Client (opsional)"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Tanggal Terima
              </label>
              <input
                type="date"
                value={receivedDate}
                onChange={(e) => setReceivedDate(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Kondisi Barang
              </label>
              <select
                value={condition}
                onChange={(e) =>
                  setCondition(e.target.value as SboItemCondition)
                }
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
              >
                {SBO_ITEM_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {SBO_ITEM_CONDITION_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700">
                Catatan
              </label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Catatan kondisi barang / lokasi serah terima..."
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
            >
              {isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              Simpan Item SBO
            </button>
          </div>
        </form>
      </Modal>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-8 text-center">
          <PackageOpen className="mx-auto mb-2 h-8 w-8 text-zinc-500" />
          <p className="text-sm font-medium text-zinc-800">
            Belum ada data material Supply by Owner
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            PM dapat menambahkan daftar barang pasokan client beserta bukti DO
            dan kondisinya di sini.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Mobile Cards (375px) */}
          <div className="space-y-3 md:hidden">
            {paginateItems(items, page, pageSize).map((item) => {
              const photos = attachments.filter((a) => a.entityId === item.id);
              return (
                <div
                  key={item.id}
                  className="space-y-2.5 rounded-xl border border-zinc-200 bg-zinc-50/50 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-zinc-900 text-sm">
                      {item.itemName}
                    </p>
                    <span
                      className={`shrink-0 rounded border px-2 py-0.5 text-[11px] font-medium ${CONDITION_BADGE[item.condition]}`}
                    >
                      {SBO_ITEM_CONDITION_LABELS[item.condition]}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <span className="rounded bg-zinc-200/70 px-2 py-0.5 font-medium text-zinc-800">
                      Rencana: {formatQty(item.qty)} {item.unit}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 font-semibold ${
                        item.receivedQty >= item.qty
                          ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                          : item.receivedQty > 0
                            ? "border border-amber-200 bg-amber-50 text-amber-800"
                            : "border border-zinc-200 bg-zinc-100 text-zinc-600"
                      }`}
                    >
                      Diterima: {formatQty(item.receivedQty)} {item.unit}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-600">
                    DO: {item.clientDoNumber || "-"}
                    {item.receivedDate
                      ? ` · Tgl: ${formatDateId(item.receivedDate)}`
                      : ""}
                  </p>
                  {item.note && (
                    <p className="text-[11px] text-zinc-500">{item.note}</p>
                  )}
                  <div className="flex items-center justify-between gap-2 border-t border-zinc-200 pt-2">
                    <button
                      type="button"
                      onClick={() => setPhotoItemId(item.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100"
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      Foto ({photos.length})
                    </button>
                    {isManager && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          disabled={isPending}
                          className="rounded-md border border-zinc-300 bg-white p-1.5 text-zinc-700 hover:bg-zinc-100"
                          title="Edit qty & detail SBO"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          disabled={isPending}
                          className="rounded-md border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                          title="Hapus item SBO"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-xl border border-zinc-200 bg-white md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-600">
                  <tr>
                    <th className="w-10 px-4 py-3 text-center font-medium">No</th>
                    <th className="px-4 py-3 font-medium">Nama Item &amp; Catatan</th>
                    <th className="px-4 py-3 font-medium">Rencana</th>
                    <th className="px-4 py-3 font-medium">Diterima</th>
                    <th className="px-4 py-3 font-medium">No. DO &amp; Tgl Terima</th>
                    <th className="px-4 py-3 font-medium">Bukti DO</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    {isManager && (
                      <th className="px-4 py-3 text-right font-medium">Aksi</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {paginateItems(items, page, pageSize).map((item, idx) => {
                    const photos = attachments.filter(
                      (a) => a.entityId === item.id
                    );
                    return (
                      <tr key={item.id} className="hover:bg-zinc-50/70">
                        <td className="px-4 py-3 text-center text-zinc-500">
                          {(page - 1) * pageSize + idx + 1}
                        </td>
                        <td className="max-w-xs px-4 py-3">
                          <p className="font-semibold text-zinc-900">
                            {item.itemName}
                          </p>
                          {item.note && (
                            <p className="mt-0.5 text-[11px] text-zinc-500">
                              {item.note}
                            </p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-medium text-zinc-800">
                          {formatQty(item.qty)} {item.unit}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span
                            className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${
                              item.receivedQty >= item.qty
                                ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                                : item.receivedQty > 0
                                  ? "border border-amber-200 bg-amber-50 text-amber-800"
                                  : "border border-zinc-200 bg-zinc-100 text-zinc-600"
                            }`}
                          >
                            {formatQty(item.receivedQty)} {item.unit}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-zinc-600">
                          <p className="font-medium text-zinc-800">
                            {item.clientDoNumber || "-"}
                          </p>
                          <p className="text-[11px] text-zinc-500">
                            {item.receivedDate
                              ? formatDateId(item.receivedDate)
                              : "Belum ada tanggal"}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <button
                            type="button"
                            onClick={() => setPhotoItemId(item.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100"
                          >
                            <ImageIcon className="h-3.5 w-3.5" />
                            Foto ({photos.length})
                          </button>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {isManager ? (
                            <select
                              value={item.condition}
                              onChange={(e) =>
                                handleConditionChange(
                                  item,
                                  e.target.value as SboItemCondition
                                )
                              }
                              disabled={isPending}
                              className={`rounded-md border px-2 py-1 text-[11px] font-medium ${CONDITION_BADGE[item.condition]}`}
                            >
                              {SBO_ITEM_CONDITIONS.map((c) => (
                                <option key={c} value={c}>
                                  {SBO_ITEM_CONDITION_LABELS[c]}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span
                              className={`rounded border px-2 py-0.5 text-[11px] font-medium ${CONDITION_BADGE[item.condition]}`}
                            >
                              {SBO_ITEM_CONDITION_LABELS[item.condition]}
                            </span>
                          )}
                        </td>
                        {isManager && (
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                disabled={isPending}
                                className="rounded-md border border-zinc-300 p-1.5 text-zinc-700 hover:bg-zinc-100"
                                title="Edit qty & detail SBO"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(item.id)}
                                disabled={isPending}
                                className="rounded-md border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                                title="Hapus item SBO"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
            <Pagination
              totalItems={items.length}
              page={page}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          </div>
        </div>
      )}

      {/* Modal Bukti DO & Foto Kondisi SBO */}
      {(() => {
        const photoItem = photoItemId
          ? items.find((i) => i.id === photoItemId) ?? null
          : null;
        const itemPhotos = photoItem
          ? attachments.filter((a) => a.entityId === photoItem.id)
          : [];
        return (
          <Modal
            open={Boolean(photoItem)}
            onClose={() => setPhotoItemId(null)}
            title={`Bukti DO & Foto — ${photoItem?.itemName ?? ""}`}
            subtitle={
              photoItem
                ? `No. DO: ${photoItem.clientDoNumber || "-"} · Rencana: ${formatQty(photoItem.qty)} ${photoItem.unit} · Diterima: ${formatQty(photoItem.receivedQty)} ${photoItem.unit}`
                : undefined
            }
            size="2xl"
          >
            {photoItem && (
              <div className="space-y-4">
                {itemPhotos.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-6 text-center text-xs text-zinc-500">
                    Belum ada foto bukti DO atau kondisi barang untuk item ini.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {itemPhotos.map((photo) => (
                      <a
                        key={photo.id}
                        href={`/api/files/${photo.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="overflow-hidden rounded-lg border border-zinc-200 bg-white"
                      >
                        <img
                          src={`/api/files/${photo.id}`}
                          alt={photo.caption || "Bukti DO SBO"}
                          className="h-32 w-full object-cover"
                          loading="lazy"
                        />
                      </a>
                    ))}
                  </div>
                )}

                {isManager && (
                  <div className="border-t border-zinc-200 pt-3">
                    <PhotoUploader
                      projectId={projectId}
                      entityType="SBO_ITEM"
                      entityId={photoItem.id}
                      allowedStages={["RECEIPT", "ISSUE"]}
                      defaultStage="RECEIPT"
                      buttonLabel="Upload Bukti DO Client / Foto Kondisi"
                      compact
                      onUploaded={() => router.refresh()}
                    />
                  </div>
                )}
              </div>
            )}
          </Modal>
        );
      })()}

      {/* Modal Edit Item SBO */}
      <Modal
        open={Boolean(editingItem) && isManager}
        onClose={() => {
          setEditingItem(null);
          setFeedback(null);
        }}
        title="Edit Material Supply by Owner"
        subtitle="Perbarui jumlah qty yang diterima, nomor DO client, kondisi, atau catatan."
        size="2xl"
      >
        <form onSubmit={handleUpdate} className="space-y-4">
          {feedback?.type === "error" && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {feedback.message}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700">
                Nama Item
              </label>
              <input
                type="text"
                required
                value={editItemName}
                onChange={(e) => setEditItemName(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Qty Rencana &amp; Satuan
              </label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={0.01}
                  step="0.01"
                  required
                  value={editQty}
                  onChange={(e) => setEditQty(e.target.value)}
                  className="w-24 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                />
                <input
                  type="text"
                  required
                  value={editUnit}
                  onChange={(e) => setEditUnit(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-emerald-700">
                Qty Diterima (Aktual)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                required
                value={editReceivedQty}
                onChange={(e) => setEditReceivedQty(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                No. DO Client
              </label>
              <input
                type="text"
                value={editDoNumber}
                onChange={(e) => setEditDoNumber(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Tanggal Terima
              </label>
              <input
                type="date"
                value={editReceivedDate}
                onChange={(e) => setEditReceivedDate(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Kondisi Barang
              </label>
              <select
                value={editCondition}
                onChange={(e) =>
                  setEditCondition(e.target.value as SboItemCondition)
                }
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
              >
                {SBO_ITEM_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {SBO_ITEM_CONDITION_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700">
                Catatan
              </label>
              <textarea
                rows={3}
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setFeedback(null);
              }}
              className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
            >
              {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Simpan Perubahan
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
