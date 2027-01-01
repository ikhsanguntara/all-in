"use client";
/* eslint-disable @next/next/no-img-element */

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, PackageOpen, Plus, Trash2 } from "lucide-react";
import {
  createSboItemAction,
  deleteSboItemAction,
  updateSboItemAction,
} from "@/app/actions/sbo";
import { PhotoUploader } from "@/components/shared/PhotoUploader";
import {
  DELIVERY_ITEM_CONDITIONS,
  DELIVERY_ITEM_CONDITION_LABELS,
  MANAGER_ROLES,
  type DeliveryItemCondition,
  type UserRole,
} from "@/lib/constants";
import { formatDateId, formatQty } from "@/lib/formatters";

export interface SboItemRow {
  id: string;
  itemName: string;
  qty: number;
  unit: string;
  clientDoNumber: string | null;
  receivedDate: string | null;
  condition: DeliveryItemCondition;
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

const CONDITION_BADGE: Record<DeliveryItemCondition, string> = {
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

  const [itemName, setItemName] = useState("");
  const [qty, setQty] = useState("1");
  const [unit, setUnit] = useState(unitOptions[0] ?? "pcs");
  const [clientDoNumber, setClientDoNumber] = useState("");
  const [receivedDate, setReceivedDate] = useState("");
  const [condition, setCondition] = useState<DeliveryItemCondition>("OK");
  const [note, setNote] = useState("");

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createSboItemAction({
        projectId,
        itemName,
        qty,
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
      setClientDoNumber("");
      setReceivedDate("");
      setCondition("OK");
      setNote("");
      setFeedback({
        type: "success",
        message: "Material Supply by Owner berhasil ditambahkan.",
      });
      router.refresh();
    });
  }

  function handleConditionChange(
    item: SboItemRow,
    nextCondition: DeliveryItemCondition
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
      <div>
        <h2 className="text-base font-semibold text-zinc-900">
          Supply by Owner (SBO) — Keramik, Logo, Backwall, Lampu, dll.
        </h2>
        <p className="text-xs text-zinc-500">
          PM mencatat daftar material titipan/pasokan owner beserta nomor & foto
          bukti DO dari client serta kondisi barang.
        </p>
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

      {isManager && (
        <form
          onSubmit={handleCreate}
          className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4"
        >
          <p className="text-xs font-semibold text-zinc-800">
            Tambah Material Supply by Owner
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <input
              type="text"
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="Nama item (Keramik / Logo / Lampu)"
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 sm:col-span-2"
            />
            <div className="flex gap-1.5">
              <input
                type="number"
                min={0.01}
                step="0.01"
                required
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                placeholder="Qty"
                className="w-20 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900"
              />
              <input
                type="text"
                required
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="Satuan"
                className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900"
              />
            </div>
            <input
              type="text"
              value={clientDoNumber}
              onChange={(e) => setClientDoNumber(e.target.value)}
              placeholder="No. DO Client"
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900"
            />
            <input
              type="date"
              value={receivedDate}
              onChange={(e) => setReceivedDate(e.target.value)}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900"
            />
            <select
              value={condition}
              onChange={(e) =>
                setCondition(e.target.value as DeliveryItemCondition)
              }
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900"
            >
              {DELIVERY_ITEM_CONDITIONS.map((c) => (
                <option key={c} value={c}>
                  {DELIVERY_ITEM_CONDITION_LABELS[c]}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Catatan kondisi barang / lokasi serah terima..."
              className="flex-1 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900"
            />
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
      )}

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
          {items.map((item) => {
            const photos = attachments.filter((a) => a.entityId === item.id);
            return (
              <div
                key={item.id}
                className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/50 p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-zinc-900">
                        {item.itemName}
                      </p>
                      <span className="rounded bg-zinc-200/70 px-2 py-0.5 text-xs font-medium text-zinc-800">
                        {formatQty(item.qty)} {item.unit}
                      </span>
                      {!isManager && (
                        <span
                          className={`rounded border px-2 py-0.5 text-xs font-medium ${CONDITION_BADGE[item.condition]}`}
                        >
                          {DELIVERY_ITEM_CONDITION_LABELS[item.condition]}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-600">
                      No. DO Client:{" "}
                      <span className="font-medium text-zinc-900">
                        {item.clientDoNumber || "-"}
                      </span>
                      {item.receivedDate
                        ? ` · Tgl Terima: ${formatDateId(item.receivedDate)}`
                        : ""}
                    </p>
                    {item.note && (
                      <p className="text-xs text-zinc-500">{item.note}</p>
                    )}
                  </div>

                  {isManager && (
                    <div className="flex items-center gap-2">
                      <select
                        value={item.condition}
                        onChange={(e) =>
                          handleConditionChange(
                            item,
                            e.target.value as DeliveryItemCondition
                          )
                        }
                        disabled={isPending}
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium ${CONDITION_BADGE[item.condition]}`}
                      >
                        {DELIVERY_ITEM_CONDITIONS.map((c) => (
                          <option key={c} value={c}>
                            {DELIVERY_ITEM_CONDITION_LABELS[c]}
                          </option>
                        ))}
                      </select>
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
                  )}
                </div>

                {/* Bukti DO dari Client & Foto Kondisi */}
                <div className="space-y-2 border-t border-zinc-200 pt-3">
                  <p className="text-[11px] font-medium text-zinc-600">
                    Bukti DO dari Client & Foto Kondisi ({photos.length})
                  </p>
                  {photos.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                      {photos.map((photo) => (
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
                            className="h-20 w-full object-cover"
                            loading="lazy"
                          />
                        </a>
                      ))}
                    </div>
                  )}
                  {isManager && (
                    <PhotoUploader
                      projectId={projectId}
                      entityType="SBO_ITEM"
                      entityId={item.id}
                      allowedStages={["RECEIPT", "ISSUE"]}
                      defaultStage="RECEIPT"
                      buttonLabel="Upload Bukti DO Client / Foto Kondisi"
                      compact
                      onUploaded={() => router.refresh()}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
