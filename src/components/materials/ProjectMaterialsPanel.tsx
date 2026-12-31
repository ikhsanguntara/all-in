"use client";
/* eslint-disable @next/next/no-img-element */

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Download,
  Loader2,
  Package,
  Plus,
  Send,
  Trash2,
  Truck,
  X,
  XCircle,
} from "lucide-react";
import {
  adjustProjectStockAction,
  cancelDeliveryAction,
  createDeliveryAction,
  markDeliveryReadyAction,
  receiveDeliveryAction,
  shipDeliveryAction,
} from "@/app/actions/deliveries";
import { Modal } from "@/components/shared/Modal";
import { PhotoUploader } from "@/components/shared/PhotoUploader";
import {
  DELIVERY_ITEM_CONDITIONS,
  DELIVERY_ITEM_CONDITION_LABELS,
  DELIVERY_STATUS_LABELS,
  FIELD_ROLES,
  GATE_PASS_STATUSES,
  GATE_PASS_STATUS_LABELS,
  STOCK_MOVEMENT_TYPES,
  STOCK_MOVEMENT_TYPE_LABELS,
  SUPPLY_BY_LABELS,
  SUPPLY_BY_OPTIONS,
  WAREHOUSE_ROLES,
  type DeliveryItemCondition,
  type DeliveryStatus,
  type GatePassStatus,
  type StockMovementType,
  type SupplyBy,
  type UserRole,
} from "@/lib/constants";
import { formatDateId, formatDateTimeId, formatQty } from "@/lib/formatters";

export interface CatalogMaterialOption {
  id: string;
  sku: string;
  name: string;
  unit: string;
  centralStockQty: number;
}

export interface ProjectStockRow {
  id: string;
  materialId: string;
  sku: string;
  name: string;
  unit: string;
  siteStockQty: number;
  minStock: number;
}

export interface DeliveryAttachmentInfo {
  id: string;
  entityType: string;
  entityId: string;
  stage: string;
  caption: string | null;
}

export interface DeliveryItemInfo {
  id: string;
  materialId: string;
  sku: string;
  materialName: string;
  unit: string;
  supplyBy: SupplyBy;
  qty: number;
  receivedQty: number | null;
  condition: DeliveryItemCondition | null;
  note: string | null;
}

export interface DeliveryRow {
  id: string;
  deliveryCode: string;
  status: DeliveryStatus;
  scheduledDate: string;
  loadingSlot: string | null;
  driverName: string | null;
  vehiclePlate: string | null;
  gatePassStatus: GatePassStatus;
  shippedAt: string | null;
  receivedAt: string | null;
  notes: string | null;
  items: DeliveryItemInfo[];
}

export interface StockMovementRow {
  id: string;
  materialName: string;
  sku: string;
  unit: string;
  scope: string;
  type: StockMovementType;
  qty: number;
  stockAfter: number;
  referenceNote: string | null;
  createdByName: string;
  createdAt: string;
}

interface ProjectMaterialsPanelProps {
  projectId: string;
  userRole: UserRole;
  requirePhotoPerDeliveryItem: boolean;
  catalogMaterials: CatalogMaterialOption[];
  projectStocks: ProjectStockRow[];
  deliveries: DeliveryRow[];
  attachments: DeliveryAttachmentInfo[];
  movements: StockMovementRow[];
}

export function ProjectMaterialsPanel({
  projectId,
  userRole,
  requirePhotoPerDeliveryItem,
  catalogMaterials,
  projectStocks,
  deliveries,
  attachments,
  movements,
}: ProjectMaterialsPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const canManageWarehouse = WAREHOUSE_ROLES.includes(userRole);
  const canReceive = FIELD_ROLES.includes(userRole);

  const [showNewDelivery, setShowNewDelivery] = useState(false);
  const [scheduledDate, setScheduledDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [loadingSlot, setLoadingSlot] = useState("22:00-00:00");
  const [driverName, setDriverName] = useState("");
  const [vehiclePlate, setVehiclePlate] = useState("");
  const [gatePassStatus, setGatePassStatus] =
    useState<GatePassStatus>("NOT_NEEDED");
  const [notes, setNotes] = useState("");
  const [draftItems, setDraftItems] = useState<
    Array<{ materialId: string; supplyBy: SupplyBy; qty: string; note: string }>
  >(() =>
    catalogMaterials[0]
      ? [
          {
            materialId: catalogMaterials[0].id,
            supplyBy: "CONTRACTOR",
            qty: "1",
            note: "",
          },
        ]
      : []
  );

  // State untuk form mutasi stok proyek
  const [showStockModal, setShowStockModal] = useState(false);
  const [adjMaterialId, setAdjMaterialId] = useState(
    catalogMaterials[0]?.id ?? ""
  );
  const [adjType, setAdjType] = useState<StockMovementType>("OUT");
  const [adjQty, setAdjQty] = useState("1");
  const [adjNote, setAdjNote] = useState("");

  // State untuk input penerimaan per delivery_item
  const [receiveInputs, setReceiveInputs] = useState<
    Record<
      string,
      { receivedQty: string; condition: DeliveryItemCondition; note: string }
    >
  >(() => {
    const map: Record<
      string,
      { receivedQty: string; condition: DeliveryItemCondition; note: string }
    > = {};
    for (const d of deliveries) {
      for (const item of d.items) {
        map[item.id] = {
          receivedQty: String(item.receivedQty ?? item.qty),
          condition: item.condition ?? "OK",
          note: item.note ?? "",
        };
      }
    }
    return map;
  });

  function updateReceiveField(
    itemId: string,
    patch: Partial<{
      receivedQty: string;
      condition: DeliveryItemCondition;
      note: string;
    }>
  ) {
    setReceiveInputs((prev) => ({
      ...prev,
      [itemId]: {
        ...(prev[itemId] ?? { receivedQty: "0", condition: "OK", note: "" }),
        ...patch,
      },
    }));
  }

  function handleCreateDelivery(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createDeliveryAction({
        projectId,
        scheduledDate,
        loadingSlot,
        driverName,
        vehiclePlate,
        gatePassStatus,
        notes,
        items: draftItems,
      });
      if (!res.success || !res.data) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal membuat surat jalan.",
        });
        return;
      }
      setShowNewDelivery(false);
      setNotes("");
      setFeedback({
        type: "success",
        message: `Surat jalan ${res.data.deliveryCode} berhasil dibuat.`,
      });
      router.refresh();
    });
  }

  function handleDeliveryStatus(
    action: "ready" | "ship" | "cancel",
    deliveryId: string
  ) {
    setFeedback(null);
    startTransition(async () => {
      const fn =
        action === "ready"
          ? markDeliveryReadyAction
          : action === "ship"
            ? shipDeliveryAction
            : cancelDeliveryAction;
      const res = await fn({ projectId, deliveryId });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal memperbarui status surat jalan.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message:
          action === "ship"
            ? "Surat jalan dikirim & stok pusat dipotong secara atomik."
            : action === "cancel"
              ? "Surat jalan dibatalkan (stok dikembalikan jika sudah dikirim)."
              : "Surat jalan ditandai Siap Kirim.",
      });
      router.refresh();
    });
  }

  function handleReceiveDelivery(delivery: DeliveryRow) {
    setFeedback(null);
    startTransition(async () => {
      const payloadItems = delivery.items.map((item) => {
        const entry = receiveInputs[item.id] ?? {
          receivedQty: String(item.qty),
          condition: "OK" as DeliveryItemCondition,
          note: "",
        };
        return {
          deliveryItemId: item.id,
          receivedQty: entry.receivedQty,
          condition: entry.condition,
          note: entry.note,
        };
      });

      const res = await receiveDeliveryAction({
        projectId,
        deliveryId: delivery.id,
        items: payloadItems,
      });

      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal mengonfirmasi penerimaan barang.",
        });
        return;
      }

      setFeedback({
        type: "success",
        message: `Penerimaan ${delivery.deliveryCode} dikonfirmasi & stok lokasi proyek bertambah.`,
      });
      router.refresh();
    });
  }

  function handleAdjustProjectStock(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await adjustProjectStockAction({
        projectId,
        materialId: adjMaterialId,
        type: adjType,
        qty: adjQty,
        referenceNote: adjNote,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal mencatat pemakaian stok proyek.",
        });
        return;
      }
      setShowStockModal(false);
      setAdjNote("");
      setFeedback({
        type: "success",
        message: "Mutasi stok lokasi proyek berhasil dicatat.",
      });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">
            Material Proyek & Surat Jalan
          </h2>
          <p className="text-xs text-zinc-400">
            Stok lokasi proyek, mutasi, dan perbandingan foto kirim vs terima
            per barang.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canManageWarehouse && (
            <>
              <a
                href={`/api/exports/deliveries?projectId=${projectId}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
              >
                <Download className="h-3.5 w-3.5" />
                Export SJ (.xlsx)
              </a>
              <button
                type="button"
                onClick={() => setShowNewDelivery((p) => !p)}
                disabled={catalogMaterials.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Buat Surat Jalan
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setShowStockModal(true)}
            disabled={catalogMaterials.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
          >
            <Package className="h-3.5 w-3.5" />
            Catat Pemakaian Stok
          </button>
        </div>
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

      {/* Modal Buat Surat Jalan */}
      <Modal
        open={showNewDelivery && canManageWarehouse}
        onClose={() => setShowNewDelivery(false)}
        title="Buat Surat Jalan Baru"
        subtitle="Nomor surat jalan (SJ-AI-YYYYMM-XXXX) akan digenerate otomatis."
        size="2xl"
      >
        <form onSubmit={handleCreateDelivery} className="space-y-4">

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-300">
                Tanggal Kirim
              </label>
              <input
                type="date"
                required
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-300">
                Slot Loading Mall
              </label>
              <input
                type="text"
                value={loadingSlot}
                onChange={(e) => setLoadingSlot(e.target.value)}
                placeholder="22:00-00:00"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-300">
                Status Gate Pass
              </label>
              <select
                value={gatePassStatus}
                onChange={(e) =>
                  setGatePassStatus(e.target.value as GatePassStatus)
                }
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              >
                {GATE_PASS_STATUSES.map((g) => (
                  <option key={g} value={g}>
                    {GATE_PASS_STATUS_LABELS[g]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-300">
                Nama Driver (Opsional)
              </label>
              <input
                type="text"
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-300">
                Plat Nomor (Opsional)
              </label>
              <input
                type="text"
                value={vehiclePlate}
                onChange={(e) => setVehiclePlate(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-300">
                Catatan
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-zinc-200">
                Daftar Barang
              </p>
              <button
                type="button"
                onClick={() =>
                  setDraftItems((prev) => [
                    ...prev,
                    {
                      materialId: catalogMaterials[0]?.id ?? "",
                      supplyBy: "CONTRACTOR",
                      qty: "1",
                      note: "",
                    },
                  ])
                }
                className="text-xs font-medium text-amber-400 hover:text-amber-300"
              >
                + Tambah Baris
              </button>
            </div>

            {draftItems.map((row, idx) => (
              <div
                key={idx}
                className="grid gap-2 rounded-lg border border-zinc-800 bg-zinc-950/60 p-3 sm:grid-cols-[1fr_140px_100px_1fr_auto]"
              >
                <select
                  value={row.materialId}
                  onChange={(e) =>
                    setDraftItems((prev) =>
                      prev.map((x, i) =>
                        i === idx ? { ...x, materialId: e.target.value } : x
                      )
                    )
                  }
                  className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs text-zinc-100"
                >
                  {catalogMaterials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.sku} — {m.name} (Pusat: {formatQty(m.centralStockQty)}{" "}
                      {m.unit})
                    </option>
                  ))}
                </select>
                <select
                  value={row.supplyBy}
                  onChange={(e) =>
                    setDraftItems((prev) =>
                      prev.map((x, i) =>
                        i === idx
                          ? { ...x, supplyBy: e.target.value as SupplyBy }
                          : x
                      )
                    )
                  }
                  className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs text-zinc-100"
                >
                  {SUPPLY_BY_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {SUPPLY_BY_LABELS[s]}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0.01}
                  step="0.01"
                  required
                  value={row.qty}
                  onChange={(e) =>
                    setDraftItems((prev) =>
                      prev.map((x, i) =>
                        i === idx ? { ...x, qty: e.target.value } : x
                      )
                    )
                  }
                  placeholder="Qty"
                  className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs text-zinc-100"
                />
                <input
                  type="text"
                  value={row.note}
                  onChange={(e) =>
                    setDraftItems((prev) =>
                      prev.map((x, i) =>
                        i === idx ? { ...x, note: e.target.value } : x
                      )
                    )
                  }
                  placeholder="Catatan item"
                  className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs text-zinc-100"
                />
                {draftItems.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraftItems((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="rounded-md border border-red-500/30 p-2 text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewDelivery(false)}
              className="rounded-lg border border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-300"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-60"
            >
              {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Simpan Surat Jalan
            </button>
          </div>
        </form>
      </Modal>

      {/* Daftar Surat Jalan */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-zinc-200">
          Daftar Surat Jalan ({deliveries.length})
        </h3>

        {deliveries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 p-8 text-center">
            <Truck className="mx-auto mb-2 h-8 w-8 text-zinc-500" />
            <p className="text-sm font-medium text-zinc-200">
              Belum ada surat jalan untuk proyek ini
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              {canManageWarehouse
                ? "Klik Buat Surat Jalan untuk mengirim material ke unit mall."
                : "Surat jalan yang dikirim ke proyek ini akan muncul di sini."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {deliveries.map((delivery) => {
              const docPhotos = attachments.filter(
                (a) =>
                  a.entityType === "DELIVERY_DOC" && a.entityId === delivery.id
              );

              return (
                <div
                  key={delivery.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-amber-300">
                          {delivery.deliveryCode}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            delivery.status === "RECEIVED"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : delivery.status === "SHIPPED"
                                ? "bg-amber-500/15 text-amber-300"
                                : delivery.status === "CANCELLED"
                                  ? "bg-red-500/15 text-red-400"
                                  : "bg-zinc-800 text-zinc-300"
                          }`}
                        >
                          {DELIVERY_STATUS_LABELS[delivery.status]}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-zinc-400">
                        Jadwal: {formatDateId(delivery.scheduledDate)}
                        {delivery.loadingSlot
                          ? ` · Slot ${delivery.loadingSlot}`
                          : ""}
                        {delivery.driverName
                          ? ` · Driver: ${delivery.driverName}`
                          : ""}
                        {delivery.vehiclePlate
                          ? ` (${delivery.vehiclePlate})`
                          : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {canManageWarehouse && delivery.status === "REQUESTED" && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() =>
                            handleDeliveryStatus("ready", delivery.id)
                          }
                          className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                        >
                          Tandai Siap Kirim
                        </button>
                      )}
                      {canManageWarehouse &&
                        (delivery.status === "REQUESTED" ||
                          delivery.status === "READY") && (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() =>
                              handleDeliveryStatus("ship", delivery.id)
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
                          >
                            <Send className="h-3.5 w-3.5" />
                            Kirim (SHIPPED)
                          </button>
                        )}
                      {canManageWarehouse &&
                        delivery.status !== "RECEIVED" &&
                        delivery.status !== "CANCELLED" && (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() =>
                              handleDeliveryStatus("cancel", delivery.id)
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/10"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Batalkan
                          </button>
                        )}
                    </div>
                  </div>

                  {/* Daftar Item & Foto Side-by-Side DISPATCH vs RECEIPT */}
                  <div className="space-y-3">
                    {delivery.items.map((item) => {
                      const dispatchPhotos = attachments.filter(
                        (a) =>
                          a.entityType === "DELIVERY_ITEM" &&
                          a.entityId === item.id &&
                          a.stage === "DISPATCH"
                      );
                      const receiptPhotos = attachments.filter(
                        (a) =>
                          a.entityType === "DELIVERY_ITEM" &&
                          a.entityId === item.id &&
                          a.stage === "RECEIPT"
                      );
                      const recInput = receiveInputs[item.id] ?? {
                        receivedQty: String(item.qty),
                        condition: "OK" as DeliveryItemCondition,
                        note: "",
                      };

                      return (
                        <div
                          key={item.id}
                          className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3.5 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-medium text-zinc-100">
                                <span className="font-mono text-xs text-amber-300">
                                  {item.sku}
                                </span>{" "}
                                — {item.materialName}
                              </p>
                              <p className="text-xs text-zinc-400">
                                Dikirim: {formatQty(item.qty)} {item.unit} ·{" "}
                                {SUPPLY_BY_LABELS[item.supplyBy]}
                                {item.receivedQty !== null &&
                                  ` · Diterima: ${formatQty(item.receivedQty)} ${item.unit} (${
                                    item.condition
                                      ? DELIVERY_ITEM_CONDITION_LABELS[
                                          item.condition
                                        ]
                                      : "-"
                                  })`}
                              </p>
                            </div>
                          </div>

                          {/* Foto Side-by-Side */}
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="space-y-2 rounded-lg border border-zinc-800/80 bg-zinc-900/40 p-2.5">
                              <p className="text-[11px] font-semibold text-zinc-300">
                                Foto Kirim (DISPATCH) — {dispatchPhotos.length}
                              </p>
                              {dispatchPhotos.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {dispatchPhotos.map((p) => (
                                    <a
                                      key={p.id}
                                      href={`/api/files/${p.id}`}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      <img
                                        src={`/api/files/${p.id}`}
                                        alt={p.caption || "Foto kirim"}
                                        className="h-16 w-16 rounded-md border border-zinc-700 object-cover"
                                        loading="lazy"
                                      />
                                    </a>
                                  ))}
                                </div>
                              )}
                              {canManageWarehouse &&
                                delivery.status !== "RECEIVED" &&
                                delivery.status !== "CANCELLED" && (
                                  <PhotoUploader
                                    projectId={projectId}
                                    entityType="DELIVERY_ITEM"
                                    entityId={item.id}
                                    allowedStages={["DISPATCH"]}
                                    compact
                                    buttonLabel="Foto Kirim"
                                    onUploaded={() => router.refresh()}
                                  />
                                )}
                            </div>

                            <div className="space-y-2 rounded-lg border border-zinc-800/80 bg-zinc-900/40 p-2.5">
                              <p className="text-[11px] font-semibold text-zinc-300">
                                Foto Terima (RECEIPT) — {receiptPhotos.length}
                                {requirePhotoPerDeliveryItem &&
                                  delivery.status === "SHIPPED" &&
                                  receiptPhotos.length === 0 && (
                                    <span className="ml-1 text-red-400">
                                      (Wajib)
                                    </span>
                                  )}
                              </p>
                              {receiptPhotos.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {receiptPhotos.map((p) => (
                                    <a
                                      key={p.id}
                                      href={`/api/files/${p.id}`}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      <img
                                        src={`/api/files/${p.id}`}
                                        alt={p.caption || "Foto terima"}
                                        className="h-16 w-16 rounded-md border border-zinc-700 object-cover"
                                        loading="lazy"
                                      />
                                    </a>
                                  ))}
                                </div>
                              )}
                              {canReceive && delivery.status === "SHIPPED" && (
                                <PhotoUploader
                                  projectId={projectId}
                                  entityType="DELIVERY_ITEM"
                                  entityId={item.id}
                                  allowedStages={["RECEIPT"]}
                                  compact
                                  buttonLabel="Foto Terima"
                                  onUploaded={() => router.refresh()}
                                />
                              )}
                            </div>
                          </div>

                          {/* Input ReceivedQty & Condition */}
                          {canReceive && delivery.status === "SHIPPED" && (
                            <div className="grid gap-2 pt-1 sm:grid-cols-3">
                              <input
                                type="number"
                                min={0}
                                step="0.01"
                                value={recInput.receivedQty}
                                onChange={(e) =>
                                  updateReceiveField(item.id, {
                                    receivedQty: e.target.value,
                                  })
                                }
                                placeholder="Qty diterima"
                                className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs text-zinc-100"
                              />
                              <select
                                value={recInput.condition}
                                onChange={(e) =>
                                  updateReceiveField(item.id, {
                                    condition: e.target
                                      .value as DeliveryItemCondition,
                                  })
                                }
                                className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs text-zinc-100"
                              >
                                {DELIVERY_ITEM_CONDITIONS.map((c) => (
                                  <option key={c} value={c}>
                                    {DELIVERY_ITEM_CONDITION_LABELS[c]}
                                  </option>
                                ))}
                              </select>
                              <input
                                type="text"
                                value={recInput.note}
                                onChange={(e) =>
                                  updateReceiveField(item.id, {
                                    note: e.target.value,
                                  })
                                }
                                placeholder="Catatan selisih / kondisi"
                                className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs text-zinc-100"
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Dokumen SJ & Tombol Konfirmasi Diterima */}
                  <div className="flex flex-col gap-3 border-t border-zinc-800 pt-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                      {docPhotos.map((p) => (
                        <a
                          key={p.id}
                          href={`/api/files/${p.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded border border-zinc-700 px-2 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800"
                        >
                          Dokumen SJ
                        </a>
                      ))}
                      {canReceive && delivery.status === "SHIPPED" && (
                        <PhotoUploader
                          projectId={projectId}
                          entityType="DELIVERY_DOC"
                          entityId={delivery.id}
                          allowedStages={["RECEIPT"]}
                          compact
                          buttonLabel="Foto Dokumen SJ (Opsional)"
                          onUploaded={() => router.refresh()}
                        />
                      )}
                    </div>

                    {canReceive && delivery.status === "SHIPPED" && (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleReceiveDelivery(delivery)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
                      >
                        {isPending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        Konfirmasi Diterima
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Stok Material Proyek */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-zinc-200">
          Stok Material di Lokasi Proyek
        </h3>
        {projectStocks.length === 0 ? (
          <p className="text-xs text-zinc-400">
            Belum ada stok material yang masuk ke lokasi proyek ini.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900/40">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-zinc-900/80 text-xs text-zinc-400">
                <tr>
                  <th className="px-4 py-2.5 font-medium">SKU</th>
                  <th className="px-4 py-2.5 font-medium">Material</th>
                  <th className="px-4 py-2.5 font-medium">Stok Lokasi</th>
                  <th className="px-4 py-2.5 font-medium">Min. Stok</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {projectStocks.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-2.5 font-mono text-xs text-amber-300">
                      {s.sku}
                    </td>
                    <td className="px-4 py-2.5 text-zinc-100">{s.name}</td>
                    <td className="px-4 py-2.5 font-semibold text-zinc-100">
                      {formatQty(s.siteStockQty)} {s.unit}
                    </td>
                    <td className="px-4 py-2.5 text-zinc-400">
                      {formatQty(s.minStock)} {s.unit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Riwayat Mutasi Stok */}
      {movements.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-zinc-200">
            Riwayat Mutasi Stok Terbaru
          </h3>
          <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900/40">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-800 bg-zinc-900/80 text-zinc-400">
                <tr>
                  <th className="px-4 py-2.5">Waktu</th>
                  <th className="px-4 py-2.5">Material</th>
                  <th className="px-4 py-2.5">Scope / Tipe</th>
                  <th className="px-4 py-2.5">Qty</th>
                  <th className="px-4 py-2.5">Saldo</th>
                  <th className="px-4 py-2.5">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {movements.map((mv) => (
                  <tr key={mv.id}>
                    <td className="px-4 py-2 text-zinc-400">
                      {formatDateTimeId(mv.createdAt)}
                    </td>
                    <td className="px-4 py-2 text-zinc-200">
                      {mv.sku} — {mv.materialName}
                    </td>
                    <td className="px-4 py-2 text-zinc-300">
                      {mv.scope} · {STOCK_MOVEMENT_TYPE_LABELS[mv.type]}
                    </td>
                    <td className="px-4 py-2 font-medium text-zinc-100">
                      {formatQty(mv.qty)} {mv.unit}
                    </td>
                    <td className="px-4 py-2 text-zinc-300">
                      {formatQty(mv.stockAfter)} {mv.unit}
                    </td>
                    <td className="px-4 py-2 text-zinc-400">
                      {mv.referenceNote ?? "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Modal Mutasi Stok Proyek */}
      {showStockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleAdjustProjectStock}
            className="w-full max-w-md space-y-4 rounded-xl border border-zinc-800 bg-zinc-900 p-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">
                Mutasi Stok Lokasi Proyek
              </h3>
              <button
                type="button"
                onClick={() => setShowStockModal(false)}
                className="text-zinc-400 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <select
                value={adjMaterialId}
                onChange={(e) => setAdjMaterialId(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              >
                {catalogMaterials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.sku} — {m.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={adjType}
                  onChange={(e) =>
                    setAdjType(e.target.value as StockMovementType)
                  }
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                >
                  {STOCK_MOVEMENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {STOCK_MOVEMENT_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0.01}
                  step="0.01"
                  required
                  value={adjQty}
                  onChange={(e) => setAdjQty(e.target.value)}
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                />
              </div>
              <input
                type="text"
                required
                minLength={2}
                value={adjNote}
                onChange={(e) => setAdjNote(e.target.value)}
                placeholder="Mis. Pemakaian partisi zona kasir"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowStockModal(false)}
                className="rounded-lg border border-zinc-700 px-3.5 py-2 text-xs text-zinc-300"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
              >
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
