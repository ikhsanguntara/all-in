"use client";
/* eslint-disable @next/next/no-img-element */

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Eye,
  FileText,
  Hammer,
  History,
  Loader2,
  Package,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  Truck,
  Wrench,
  XCircle,
} from "lucide-react";
import {
  adjustProjectStockAction,
  cancelDeliveryAction,
  createDeliveryAction,
  createFollowUpDeliveryAction,
  markDeliveryReadyAction,
  receiveDeliveryAction,
  returnInventoryToolAction,
  shipDeliveryAction,
  updateDeliveryAction,
} from "@/app/actions/deliveries";
import { Modal } from "@/components/shared/Modal";
import { paginateItems, Pagination } from "@/components/shared/Pagination";
import { PhotoUploader } from "@/components/shared/PhotoUploader";
import {
  DELIVERY_ITEM_CONDITIONS,
  DELIVERY_ITEM_CONDITION_LABELS,
  DELIVERY_ITEM_SOURCE_LABELS,
  DELIVERY_SCHEDULE_ROLES,
  DELIVERY_STATUS_LABELS,
  FIELD_ROLES,
  GATE_PASS_STATUSES,
  GATE_PASS_STATUS_LABELS,
  MANAGER_ROLES,
  STOCK_MOVEMENT_TYPES,
  STOCK_MOVEMENT_TYPE_LABELS,
  SUPPLY_BY_LABELS,
  SUPPLY_BY_OPTIONS,
  WAREHOUSE_ROLES,
  WAREHOUSE_STAFF_ROLES,
  WORKSHOP_ITEM_STATUS_LABELS,
  type DeliveryDispatchStatus,
  type DeliveryItemCondition,
  type DeliveryItemSource,
  type DeliveryStatus,
  type GatePassStatus,
  type StockMovementType,
  type SupplyBy,
  type UserRole,
  type WorkshopItemStatus,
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

export interface WorkshopOption {
  id: string;
  code: string;
  name: string;
  qty: number;
  unit: string;
  status: WorkshopItemStatus;
}

export interface InventoryOption {
  id: string;
  code: string;
  name: string;
  qty: number;
  unit: string;
}

export interface DeliveryItemInfo {
  id: string;
  sourceType: DeliveryItemSource;
  materialId: string | null;
  workshopItemId: string | null;
  inventoryItemId: string | null;
  workshopStatus: WorkshopItemStatus | null;
  sku: string;
  materialName: string;
  unit: string;
  supplyBy: SupplyBy;
  qty: number;
  loadedQty: number | null;
  dispatchStatus: DeliveryDispatchStatus;
  dispatchNote: string | null;
  receivedQty: number | null;
  condition: DeliveryItemCondition | null;
  note: string | null;
  returnedQty: number;
  damagedQty: number;
  lostQty: number;
  returnNote: string | null;
  returnedAt: string | null;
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
  unitOptions: string[];
  workshopItems: WorkshopOption[];
  inventoryItems: InventoryOption[];
  catalogMaterials: CatalogMaterialOption[];
  projectStocks: ProjectStockRow[];
  deliveries: DeliveryRow[];
  attachments: DeliveryAttachmentInfo[];
  movements: StockMovementRow[];
}

interface DraftDeliveryRow {
  sourceType: DeliveryItemSource;
  materialId: string;
  workshopItemId: string;
  inventoryItemId: string;
  itemCode: string;
  itemName: string;
  itemUnit: string;
  supplyBy: SupplyBy;
  qty: string;
  note: string;
}

export function ProjectMaterialsPanel({
  projectId,
  userRole,
  requirePhotoPerDeliveryItem,
  unitOptions,
  workshopItems,
  inventoryItems,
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
  const canScheduleDelivery = DELIVERY_SCHEDULE_ROLES.includes(userRole);
  const canIssueSuratJalan = WAREHOUSE_STAFF_ROLES.includes(userRole);
  const canReceive = FIELD_ROLES.includes(userRole);

  const [activeTab, setActiveTab] = useState<
    "deliveries" | "stock" | "tools" | "movements"
  >("deliveries");
  const [deliveryPage, setDeliveryPage] = useState(1);
  const [deliveryPageSize, setDeliveryPageSize] = useState(10);
  const [stockPage, setStockPage] = useState(1);
  const [stockPageSize, setStockPageSize] = useState(10);
  const [toolPage, setToolPage] = useState(1);
  const [toolPageSize, setToolPageSize] = useState(10);
  const [movementPage, setMovementPage] = useState(1);
  const [movementPageSize, setMovementPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState<DeliveryStatus | "ALL">("ALL");
  const [detailDeliveryId, setDetailDeliveryId] = useState<string | null>(null);

  const [showNewDelivery, setShowNewDelivery] = useState(false);
  const [editingDelivery, setEditingDelivery] = useState<DeliveryRow | null>(
    null
  );
  const [scheduledDate, setScheduledDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [loadingSlot, setLoadingSlot] = useState("22:00-00:00");
  const [gatePassStatus, setGatePassStatus] =
    useState<GatePassStatus>("NOT_NEEDED");
  const [notes, setNotes] = useState("");
  const [draftItems, setDraftItems] = useState<DraftDeliveryRow[]>(() =>
    catalogMaterials[0]
      ? [
          {
            sourceType: "MATERIAL",
            materialId: catalogMaterials[0].id,
            workshopItemId: "",
            inventoryItemId: "",
            itemCode: "",
            itemName: "",
            itemUnit: catalogMaterials[0].unit,
            supplyBy: "CONTRACTOR",
            qty: "1",
            note: "",
          },
        ]
      : [
          {
            sourceType: "CUSTOM",
            materialId: "",
            workshopItemId: "",
            inventoryItemId: "",
            itemCode: "",
            itemName: "",
            itemUnit: unitOptions[0] ?? "pcs",
            supplyBy: "OWNER_SBO",
            qty: "1",
            note: "",
          },
        ]
  );

  // Modal Terbitkan Surat Jalan (Orang Gudang)
  const [issueModalDelivery, setIssueModalDelivery] =
    useState<DeliveryRow | null>(null);
  const [issueDriverName, setIssueDriverName] = useState("");
  const [issueVehiclePlate, setIssueVehiclePlate] = useState("");
  const [issueGatePass, setIssueGatePass] =
    useState<GatePassStatus>("NOT_NEEDED");
  const [issueNotes, setIssueNotes] = useState("");

  // Modal Checklist Muat Hari-H sebelum SHIPPED
  const [shipModalDelivery, setShipModalDelivery] = useState<DeliveryRow | null>(
    null
  );
  const [shipDriverName, setShipDriverName] = useState("");
  const [shipVehiclePlate, setShipVehiclePlate] = useState("");
  const [shipGatePass, setShipGatePass] = useState<GatePassStatus>("NOT_NEEDED");
  const [shipNotes, setShipNotes] = useState("");
  const [shipChecklist, setShipChecklist] = useState<
    Record<
      string,
      { isLoaded: boolean; loadedQty: string; dispatchNote: string }
    >
  >({});

  // State untuk form mutasi stok proyek
  const [showStockModal, setShowStockModal] = useState(false);

  // State untuk modal pengembalian alat kerja inventaris
  const [returnToolTarget, setReturnToolTarget] = useState<{
    deliveryId: string;
    deliveryCode: string;
    item: DeliveryItemInfo;
    maxQty: number;
  } | null>(null);
  const [returnGoodQty, setReturnGoodQty] = useState("0");
  const [returnDamagedQty, setReturnDamagedQty] = useState("0");
  const [returnLostQty, setReturnLostQty] = useState("0");
  const [returnNoteInput, setReturnNoteInput] = useState("");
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

  function openCreateDeliveryModal(customDraft?: DraftDeliveryRow[]) {
    setEditingDelivery(null);
    setScheduledDate(new Date().toISOString().slice(0, 10));
    setLoadingSlot("22:00-00:00");
    setGatePassStatus("NOT_NEEDED");
    setNotes("");
    if (customDraft) {
      setDraftItems(customDraft);
    } else if (catalogMaterials[0]) {
      setDraftItems([
        {
          sourceType: "MATERIAL",
          materialId: catalogMaterials[0].id,
          workshopItemId: "",
          inventoryItemId: "",
          itemCode: "",
          itemName: "",
          itemUnit: catalogMaterials[0].unit,
          supplyBy: "CONTRACTOR",
          qty: "1",
          note: "",
        },
      ]);
    } else {
      setDraftItems([
        {
          sourceType: "CUSTOM",
          materialId: "",
          workshopItemId: "",
          inventoryItemId: "",
          itemCode: "",
          itemName: "",
          itemUnit: unitOptions[0] ?? "pcs",
          supplyBy: "OWNER_SBO",
          qty: "1",
          note: "",
        },
      ]);
    }
    setShowNewDelivery(true);
  }

  function openEditDeliveryModal(delivery: DeliveryRow) {
    setEditingDelivery(delivery);
    setScheduledDate(delivery.scheduledDate.slice(0, 10));
    setLoadingSlot(delivery.loadingSlot ?? "");
    setGatePassStatus(delivery.gatePassStatus);
    setNotes(delivery.notes ?? "");
    setDraftItems(
      delivery.items.map((item) => ({
        sourceType: item.sourceType,
        materialId: item.materialId ?? catalogMaterials[0]?.id ?? "",
        workshopItemId: item.workshopItemId ?? workshopItems[0]?.id ?? "",
        inventoryItemId: item.inventoryItemId ?? inventoryItems[0]?.id ?? "",
        itemCode: item.sku === "-" ? "" : item.sku,
        itemName: item.materialName === "-" ? "" : item.materialName,
        itemUnit: item.unit || unitOptions[0] || "pcs",
        supplyBy: item.supplyBy,
        qty: String(item.qty),
        note: item.note ?? "",
      }))
    );
    setShowNewDelivery(true);
  }

  function handleSaveDelivery(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      if (editingDelivery) {
        const res = await updateDeliveryAction({
          projectId,
          deliveryId: editingDelivery.id,
          scheduledDate,
          loadingSlot,
          gatePassStatus,
          notes,
          items: draftItems,
        });
        if (!res.success || !res.data) {
          setFeedback({
            type: "error",
            message: res.error ?? "Gagal memperbarui jadwal pengiriman.",
          });
          return;
        }
        setShowNewDelivery(false);
        setEditingDelivery(null);
        setNotes("");
        setFeedback({
          type: "success",
          message: `Detail item jadwal ${res.data.deliveryCode} berhasil diperbarui.`,
        });
        router.refresh();
        return;
      }

      const res = await createDeliveryAction({
        projectId,
        scheduledDate,
        loadingSlot,
        gatePassStatus,
        notes,
        items: draftItems,
      });
      if (!res.success || !res.data) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal membuat jadwal pengiriman.",
        });
        return;
      }
      setShowNewDelivery(false);
      setNotes("");
      setFeedback({
        type: "success",
        message: `Jadwal pengiriman ${res.data.deliveryCode} berhasil dibuat (menunggu penerbitan Surat Jalan oleh Gudang).`,
      });
      router.refresh();
    });
  }

  function openIssueSuratJalanModal(delivery: DeliveryRow) {
    setIssueModalDelivery(delivery);
    setIssueDriverName(delivery.driverName ?? "");
    setIssueVehiclePlate(delivery.vehiclePlate ?? "");
    setIssueGatePass(delivery.gatePassStatus);
    setIssueNotes(delivery.notes ?? "");
  }

  function handleIssueSuratJalan(e: React.FormEvent) {
    e.preventDefault();
    if (!issueModalDelivery) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await markDeliveryReadyAction({
        projectId,
        deliveryId: issueModalDelivery.id,
        driverName: issueDriverName,
        vehiclePlate: issueVehiclePlate,
        gatePassStatus: issueGatePass,
        notes: issueNotes,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menerbitkan Surat Jalan.",
        });
        return;
      }
      const code = issueModalDelivery.deliveryCode;
      setIssueModalDelivery(null);
      setFeedback({
        type: "success",
        message: `Surat Jalan ${code} diterbitkan dan siap dicetak.`,
      });
      router.refresh();
    });
  }

  function openShipChecklistModal(delivery: DeliveryRow) {
    setShipModalDelivery(delivery);
    setShipDriverName(delivery.driverName ?? "");
    setShipVehiclePlate(delivery.vehiclePlate ?? "");
    setShipGatePass(delivery.gatePassStatus);
    setShipNotes(delivery.notes ?? "");
    const nextChecklist: Record<
      string,
      { isLoaded: boolean; loadedQty: string; dispatchNote: string }
    > = {};
    for (const item of delivery.items) {
      const workshopLocked =
        item.sourceType === "WORKSHOP" &&
        item.workshopStatus !== "READY_TO_SHIP";
      nextChecklist[item.id] = {
        isLoaded: !workshopLocked,
        loadedQty: workshopLocked ? "0" : String(item.qty),
        dispatchNote: workshopLocked ? "Item workshop belum Siap Kirim" : "",
      };
    }
    setShipChecklist(nextChecklist);
  }

  function handleConfirmShip(e: React.FormEvent) {
    e.preventDefault();
    if (!shipModalDelivery) return;
    setFeedback(null);
    startTransition(async () => {
      const payloadItems = shipModalDelivery.items.map((item) => {
        const entry = shipChecklist[item.id] ?? {
          isLoaded: true,
          loadedQty: String(item.qty),
          dispatchNote: "",
        };
        return {
          deliveryItemId: item.id,
          isLoaded: entry.isLoaded,
          loadedQty: entry.isLoaded ? Number(entry.loadedQty) || 0 : 0,
          dispatchNote: entry.dispatchNote,
        };
      });

      const res = await shipDeliveryAction({
        projectId,
        deliveryId: shipModalDelivery.id,
        driverName: shipDriverName,
        vehiclePlate: shipVehiclePlate,
        gatePassStatus: shipGatePass,
        notes: shipNotes,
        items: payloadItems,
      });

      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal memberangkatkan surat jalan.",
        });
        return;
      }

      setShipModalDelivery(null);
      setFeedback({
        type: "success",
        message:
          "Surat jalan diberangkatkan sesuai checklist muat aktual.",
      });
      router.refresh();
    });
  }

  function handleCreateFollowUp(sourceDeliveryId: string) {
    setFeedback(null);
    const tomorrow = new Date(Date.now() + 86400000)
      .toISOString()
      .slice(0, 10);
    startTransition(async () => {
      const res = await createFollowUpDeliveryAction({
        projectId,
        sourceDeliveryId,
        scheduledDate: tomorrow,
      });
      if (!res.success || !res.data) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal membuat jadwal pengiriman susulan.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: `Jadwal susulan ${res.data.deliveryCode} berhasil dibuat untuk item yang belum terbawa.`,
      });
      router.refresh();
    });
  }

  function handleDeliveryStatus(
    action: "ready" | "cancel",
    deliveryId: string
  ) {
    setFeedback(null);
    startTransition(async () => {
      const fn =
        action === "ready" ? markDeliveryReadyAction : cancelDeliveryAction;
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
          action === "cancel"
            ? "Surat jalan dibatalkan (stok dikembalikan jika sudah dikirim)."
            : "Surat jalan ditandai Siap Kirim.",
      });
      router.refresh();
    });
  }

  function handleReceiveDelivery(delivery: DeliveryRow) {
    setFeedback(null);
    startTransition(async () => {
      const loadedItems = delivery.items.filter(
        (i) => i.dispatchStatus !== "NOT_LOADED" && (i.loadedQty ?? i.qty) > 0
      );
      const payloadItems = loadedItems.map((item) => {
        const entry = receiveInputs[item.id] ?? {
          receivedQty: String(item.loadedQty ?? item.qty),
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
          <h2 className="text-base font-semibold text-zinc-900">
            Material Proyek & Surat Jalan
          </h2>
          <p className="text-xs text-zinc-500">
            Stok lokasi proyek, mutasi, dan perbandingan foto kirim vs terima
            per barang.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canManageWarehouse && (
            <>
              <a
                href={`/api/exports/deliveries?projectId=${projectId}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-100"
              >
                <Download className="h-3.5 w-3.5" />
                Export SJ (.xlsx)
              </a>
            {canScheduleDelivery && (
              <button
                type="button"
                onClick={() => openCreateDeliveryModal()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 text-white px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-900"
              >
                <Plus className="h-3.5 w-3.5" />
                Buat Jadwal Pengiriman
              </button>
            )}
            </>
          )}
          <button
            type="button"
            onClick={() => setShowStockModal(true)}
            disabled={catalogMaterials.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-100 disabled:opacity-50"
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
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Sub-tab Navigasi Material & Pengiriman */}
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("deliveries")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
            activeTab === "deliveries"
              ? "bg-zinc-900 text-white border border-zinc-900"
              : "border border-zinc-200 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          }`}
        >
          <Truck className="h-3.5 w-3.5" />
          Jadwal &amp; Surat Jalan ({deliveries.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("stock")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
            activeTab === "stock"
              ? "bg-zinc-900 text-white border border-zinc-900"
              : "border border-zinc-200 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          }`}
        >
          <Package className="h-3.5 w-3.5" />
          Stok Lokasi Proyek ({projectStocks.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("tools")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
            activeTab === "tools"
              ? "bg-zinc-900 text-white border border-zinc-900"
              : "border border-zinc-200 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          }`}
        >
          <Wrench className="h-3.5 w-3.5" />
          Alat Kerja (Inventaris) (
          {deliveries.reduce(
            (sum, d) =>
              d.status === "SHIPPED" || d.status === "RECEIVED"
                ? sum +
                  d.items.filter(
                    (i) =>
                      i.sourceType === "INVENTORY" &&
                      i.dispatchStatus !== "NOT_LOADED"
                  ).length
                : sum,
            0
          )}
          )
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("movements")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
            activeTab === "movements"
              ? "bg-zinc-900 text-white border border-zinc-900"
              : "border border-zinc-200 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          }`}
        >
          <History className="h-3.5 w-3.5" />
          Riwayat Mutasi ({movements.length})
        </button>
      </div>

      {/* Ringkasan Item Workshop Belum Terkirim */}
      {activeTab === "deliveries" &&
        (() => {
        const unshipped = workshopItems.filter((w) => w.status !== "SHIPPED");
        const readyToShip = unshipped.filter(
          (w) => w.status === "READY_TO_SHIP"
        );
        if (unshipped.length === 0) return null;
        return (
          <div className="flex flex-col gap-3 rounded-xl border border-zinc-300 bg-zinc-100/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <Hammer className="mt-0.5 h-4 w-4 shrink-0 text-zinc-900" />
              <div className="text-xs">
                <p className="font-semibold text-zinc-900">
                  {unshipped.length} item produksi workshop belum terkirim (
                  {readyToShip.length} sudah siap kirim)
                </p>
                <p className="mt-0.5 text-zinc-500">
                  Item siap kirim dapat langsung dimasukkan ke jadwal pengiriman proyek ini.
                </p>
              </div>
            </div>
            {canScheduleDelivery && readyToShip.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  openCreateDeliveryModal(
                    readyToShip.map((w) => ({
                      sourceType: "WORKSHOP",
                      materialId: "",
                      workshopItemId: w.id,
                      inventoryItemId: "",
                      itemCode: w.code,
                      itemName: w.name,
                      itemUnit: w.unit,
                      supplyBy: "CONTRACTOR",
                      qty: String(w.qty),
                      note: "",
                    }))
                  )
                }
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-zinc-900 text-white px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-900"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                Jadwalkan {readyToShip.length} Item Siap
              </button>
            )}
          </div>
        );
      })()}

      {/* Modal Buat / Edit Jadwal Pengiriman */}
      <Modal
        open={showNewDelivery && (canScheduleDelivery || Boolean(editingDelivery))}
        onClose={() => {
          setShowNewDelivery(false);
          setEditingDelivery(null);
          setFeedback(null);
        }}
        title={
          editingDelivery
            ? `Edit Jadwal Pengiriman — ${editingDelivery.deliveryCode}`
            : "Buat Jadwal Pengiriman (PM)"
        }
        subtitle={
          editingDelivery
            ? "Ubah tanggal atau detail item yang dikirim sebelum status berubah menjadi Terkirim."
            : "Tentukan tanggal kirim dan daftar barang. Surat Jalan akan diterbitkan oleh tim Gudang."
        }
        size="2xl"
      >
        <form onSubmit={handleSaveDelivery} className="space-y-4">
          {feedback?.type === "error" && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {feedback.message}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="min-w-0 space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Tanggal Rencana Kirim
              </label>
              <input
                type="date"
                required
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div className="min-w-0 space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Slot Loading Mall
              </label>
              <input
                type="text"
                value={loadingSlot}
                onChange={(e) => setLoadingSlot(e.target.value)}
                placeholder="22:00-00:00"
                className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div className="min-w-0 space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Status Gate Pass
              </label>
              <select
                value={gatePassStatus}
                onChange={(e) =>
                  setGatePassStatus(e.target.value as GatePassStatus)
                }
                className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              >
                {GATE_PASS_STATUSES.map((g) => (
                  <option key={g} value={g}>
                    {GATE_PASS_STATUS_LABELS[g]}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-0 space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Catatan Jadwal (Opsional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Instruksi pengiriman untuk tim gudang..."
                className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-zinc-800">
                Daftar Barang ({draftItems.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {workshopItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const w =
                        workshopItems.find((x) => x.status === "READY_TO_SHIP") ??
                        workshopItems[0];
                      setDraftItems((prev) => [
                        ...prev,
                        {
                          sourceType: "WORKSHOP",
                          materialId: "",
                          workshopItemId: w.id,
                          inventoryItemId: "",
                          itemCode: w.code,
                          itemName: w.name,
                          itemUnit: w.unit,
                          supplyBy: "CONTRACTOR",
                          qty: String(w.qty),
                          note: "",
                        },
                      ]);
                    }}
                    className="rounded-md border border-zinc-300 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-zinc-900 hover:bg-zinc-200"
                  >
                    + Dari Workshop
                  </button>
                )}
                {catalogMaterials.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const m = catalogMaterials[0];
                      setDraftItems((prev) => [
                        ...prev,
                        {
                          sourceType: "MATERIAL",
                          materialId: m.id,
                          workshopItemId: "",
                          inventoryItemId: "",
                          itemCode: m.sku,
                          itemName: m.name,
                          itemUnit: m.unit,
                          supplyBy: "CONTRACTOR",
                          qty: "1",
                          note: "",
                        },
                      ]);
                    }}
                    className="rounded-md border border-zinc-300 bg-zinc-100 px-2.5 py-1 text-[11px] font-medium text-zinc-800 hover:bg-zinc-100"
                  >
                    + Material Gudang
                  </button>
                )}
                {inventoryItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const inv = inventoryItems[0];
                      setDraftItems((prev) => [
                        ...prev,
                        {
                          sourceType: "INVENTORY",
                          materialId: "",
                          workshopItemId: "",
                          inventoryItemId: inv.id,
                          itemCode: inv.code,
                          itemName: inv.name,
                          itemUnit: inv.unit,
                          supplyBy: "CONTRACTOR",
                          qty: "1",
                          note: "",
                        },
                      ]);
                    }}
                    className="rounded-md border border-zinc-300 bg-zinc-100 px-2.5 py-1 text-[11px] font-medium text-zinc-800 hover:bg-zinc-200"
                  >
                    + Alat Inventaris
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setDraftItems((prev) => [
                      ...prev,
                      {
                        sourceType: "CUSTOM",
                        materialId: "",
                        workshopItemId: "",
                        inventoryItemId: "",
                        itemCode: "",
                        itemName: "",
                        itemUnit: unitOptions[0] ?? "pcs",
                        supplyBy: "OWNER_SBO",
                        qty: "1",
                        note: "",
                      },
                    ])
                  }
                  className="rounded-md border border-zinc-300 bg-sky-500/10 px-2.5 py-1 text-[11px] font-medium text-zinc-800 hover:bg-zinc-200"
                >
                  + Manual / Titipan Client
                </button>
              </div>
            </div>

            {draftItems.map((row, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      row.sourceType === "WORKSHOP"
                        ? "bg-zinc-200 text-zinc-900"
                        : row.sourceType === "CUSTOM"
                          ? "bg-zinc-200 text-zinc-900"
                          : "bg-zinc-100 text-zinc-700"
                    }`}
                  >
                    {DELIVERY_ITEM_SOURCE_LABELS[row.sourceType]}
                  </span>
                  {draftItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraftItems((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Hapus baris item"
                      className="rounded-md border border-red-200 p-1 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {row.sourceType === "WORKSHOP" ? (
                  <div className="grid gap-2 sm:grid-cols-12">
                    <div className="min-w-0 sm:col-span-7">
                      <select
                        value={row.workshopItemId}
                        onChange={(e) => {
                          const w = workshopItems.find(
                            (item) => item.id === e.target.value
                          );
                          setDraftItems((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? {
                                    ...x,
                                    workshopItemId: e.target.value,
                                    itemCode: w?.code ?? "",
                                    itemName: w?.name ?? "",
                                    itemUnit: w?.unit ?? "pcs",
                                    qty: w ? String(w.qty) : x.qty,
                                  }
                                : x
                            )
                          );
                        }}
                        className="w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      >
                        {workshopItems.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.code} — {w.name} ({formatQty(w.qty)} {w.unit}) [
                            {WORKSHOP_ITEM_STATUS_LABELS[w.status]}]
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="min-w-0 sm:col-span-3">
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
                        className="w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      >
                        {SUPPLY_BY_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {SUPPLY_BY_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="min-w-0 sm:col-span-2">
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
                        className="w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      />
                    </div>
                  </div>
                ) : row.sourceType === "MATERIAL" ? (
                  <div className="grid gap-2 sm:grid-cols-12">
                    <div className="min-w-0 sm:col-span-6">
                      <select
                        value={row.materialId}
                        onChange={(e) =>
                          setDraftItems((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? { ...x, materialId: e.target.value }
                                : x
                            )
                          )
                        }
                        className="w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      >
                        {catalogMaterials.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.sku} — {m.name} (Pusat:{" "}
                            {formatQty(m.centralStockQty)} {m.unit})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="min-w-0 sm:col-span-4">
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
                        className="w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      >
                        {SUPPLY_BY_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {SUPPLY_BY_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="min-w-0 sm:col-span-2">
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
                        className="w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      />
                    </div>
                  </div>
                ) : row.sourceType === "INVENTORY" ? (
                  <div className="grid gap-2 sm:grid-cols-12">
                    <div className="min-w-0 sm:col-span-6">
                      <select
                        value={row.inventoryItemId}
                        onChange={(e) => {
                          const inv = inventoryItems.find(
                            (item) => item.id === e.target.value
                          );
                          setDraftItems((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? {
                                    ...x,
                                    inventoryItemId: e.target.value,
                                    itemCode: inv?.code ?? "",
                                    itemName: inv?.name ?? "",
                                    itemUnit: inv?.unit ?? "unit",
                                  }
                                : x
                            )
                          );
                        }}
                        className="w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      >
                        {inventoryItems.map((inv) => (
                          <option key={inv.id} value={inv.id}>
                            {inv.code} — {inv.name} (Tersedia: {inv.qty}{" "}
                            {inv.unit})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="min-w-0 sm:col-span-4">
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
                        className="w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      >
                        {SUPPLY_BY_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {SUPPLY_BY_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="min-w-0 sm:col-span-2">
                      <input
                        type="number"
                        min={1}
                        step={1}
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
                        className="w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-12">
                    <div className="min-w-0 sm:col-span-5">
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={row.itemName}
                        onChange={(e) =>
                          setDraftItems((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, itemName: e.target.value } : x
                            )
                          )
                        }
                        placeholder="Nama barang manual / titipan client"
                        className="w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      />
                    </div>
                    <div className="min-w-0 sm:col-span-2">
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
                        className="w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      />
                    </div>
                    <div className="min-w-0 sm:col-span-2">
                      {unitOptions.length > 0 ? (
                        <select
                          value={row.itemUnit}
                          onChange={(e) =>
                            setDraftItems((prev) =>
                              prev.map((x, i) =>
                                i === idx
                                  ? { ...x, itemUnit: e.target.value }
                                  : x
                              )
                            )
                          }
                          className="w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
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
                          value={row.itemUnit}
                          onChange={(e) =>
                            setDraftItems((prev) =>
                              prev.map((x, i) =>
                                i === idx
                                  ? { ...x, itemUnit: e.target.value }
                                  : x
                              )
                            )
                          }
                          placeholder="pcs"
                          className="w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                        />
                      )}
                    </div>
                    <div className="min-w-0 sm:col-span-3">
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
                        className="w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                      >
                        {SUPPLY_BY_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {SUPPLY_BY_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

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
                  placeholder="Catatan item (opsional)"
                  className="w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowNewDelivery(false);
                setEditingDelivery(null);
              }}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-medium text-zinc-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 text-white px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-900 disabled:opacity-60"
            >
              {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingDelivery ? "Simpan Perubahan" : "Simpan Jadwal Pengiriman"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Daftar Jadwal & Surat Jalan (Ringkas per Baris) */}
      {activeTab === "deliveries" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["ALL", `Semua (${deliveries.length})`],
                  [
                    "REQUESTED",
                    `Menunggu Gudang (${deliveries.filter((d) => d.status === "REQUESTED").length})`,
                  ],
                  [
                    "READY",
                    `SJ Terbit (${deliveries.filter((d) => d.status === "READY").length})`,
                  ],
                  [
                    "SHIPPED",
                    `Dikirim (${deliveries.filter((d) => d.status === "SHIPPED").length})`,
                  ],
                  [
                    "RECEIVED",
                    `Diterima (${deliveries.filter((d) => d.status === "RECEIVED").length})`,
                  ],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    statusFilter === key
                      ? "bg-zinc-900 text-white"
                      : "bg-white text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {(() => {
            const filteredDeliveries =
              statusFilter === "ALL"
                ? deliveries
                : deliveries.filter((d) => d.status === statusFilter);

            if (filteredDeliveries.length === 0) {
              return (
                <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-8 text-center">
                  <Truck className="mx-auto mb-2 h-8 w-8 text-zinc-500" />
                  <p className="text-sm font-medium text-zinc-800">
                    Belum ada jadwal pengiriman / surat jalan
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {canScheduleDelivery
                      ? "Klik Buat Jadwal Pengiriman untuk menjadwalkan barang ke proyek ini."
                      : "Jadwal pengiriman dari PM dan surat jalan gudang akan muncul di sini."}
                  </p>
                </div>
              );
            }

            return (
              <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-zinc-200 bg-zinc-100 text-zinc-500">
                    <tr>
                      <th className="w-10 px-3 py-3 text-center font-medium">No</th>
                      <th className="px-3 py-3 font-medium">Kode</th>
                      <th className="px-3 py-3 font-medium">Jadwal &amp; Slot</th>
                      <th className="px-3 py-3 font-medium">Driver / Armada</th>
                      <th className="px-3 py-3 font-medium">Daftar Barang</th>
                      <th className="px-3 py-3 font-medium">Status</th>
                      <th className="px-3 py-3 text-right font-medium">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {paginateItems(filteredDeliveries, deliveryPage, deliveryPageSize).map((delivery, idx) => {
                      const hasFollowUp =
                        canScheduleDelivery &&
                        (delivery.status === "SHIPPED" ||
                          delivery.status === "RECEIVED") &&
                        delivery.items.some(
                          (it) =>
                            it.dispatchStatus === "NOT_LOADED" ||
                            (it.loadedQty !== null && it.loadedQty < it.qty)
                        );
                      const loadedCount = delivery.items.filter(
                        (it) => it.dispatchStatus !== "NOT_LOADED"
                      ).length;

                      return (
                        <tr
                          key={delivery.id}
                          className="hover:bg-zinc-50"
                        >
                          <td className="px-3 py-3 text-center text-zinc-500">
                            {(deliveryPage - 1) * deliveryPageSize + idx + 1}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 font-mono font-semibold text-zinc-900">
                            {delivery.deliveryCode}
                          </td>
                          <td className="px-3 py-3 text-zinc-800">
                            <p>{formatDateId(delivery.scheduledDate)}</p>
                            <p className="text-[11px] text-zinc-500">
                              {delivery.loadingSlot
                                ? `Slot ${delivery.loadingSlot}`
                                : "Tanpa slot"}{" "}
                              · {GATE_PASS_STATUS_LABELS[delivery.gatePassStatus]}
                            </p>
                          </td>
                          <td className="px-3 py-3 text-zinc-700">
                            {delivery.driverName ? (
                              <>
                                <p>{delivery.driverName}</p>
                                <p className="text-[11px] text-zinc-500">
                                  {delivery.vehiclePlate ?? "-"}
                                </p>
                              </>
                            ) : (
                              <span className="text-zinc-500">Belum ditetapkan</span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-zinc-700">
                            <p className="font-medium text-zinc-900">
                              {delivery.items.length} item (
                              {loadedCount === delivery.items.length
                                ? "semua siap/dibawa"
                                : `${loadedCount} dibawa`}
                              )
                            </p>
                            <p className="max-w-[190px] truncate text-[11px] text-zinc-500">
                              {delivery.items
                                .map((it) => `${it.materialName} (${formatQty(it.qty)} ${it.unit})`)
                                .join(", ")}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-3 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                delivery.status === "RECEIVED"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : delivery.status === "SHIPPED" ||
                                      delivery.status === "READY"
                                    ? "bg-zinc-200 text-zinc-900"
                                    : delivery.status === "CANCELLED"
                                      ? "bg-red-50 text-red-700"
                                      : "bg-zinc-100 text-zinc-700"
                              }`}
                            >
                              {DELIVERY_STATUS_LABELS[delivery.status]}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setDetailDeliveryId(delivery.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 px-2.5 py-1.5 text-[11px] font-medium text-zinc-800 hover:bg-zinc-100"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                {canReceive && delivery.status === "SHIPPED"
                                  ? "Terima & Foto"
                                  : "Detail"}
                              </button>
                              {delivery.status !== "REQUESTED" && (
                                <Link
                                  href={`/projects/${projectId}/materials/deliveries/${delivery.id}/print`}
                                  target="_blank"
                                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 px-2.5 py-1.5 text-[11px] font-medium text-zinc-800 hover:bg-zinc-100"
                                >
                                  <Printer className="h-3.5 w-3.5" />
                                  Cetak SJ
                                </Link>
                              )}
                              {canManageWarehouse &&
                                (delivery.status === "REQUESTED" ||
                                  delivery.status === "READY") && (
                                  <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => openEditDeliveryModal(delivery)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 px-2.5 py-1.5 text-[11px] font-medium text-zinc-800 hover:bg-zinc-100"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                    Edit Item
                                  </button>
                                )}
                              {canIssueSuratJalan &&
                                delivery.status === "REQUESTED" && (
                                  <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() =>
                                      openIssueSuratJalanModal(delivery)
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 text-white px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-zinc-900"
                                  >
                                    <FileText className="h-3.5 w-3.5" />
                                    Buat Surat Jalan
                                  </button>
                                )}
                              {canIssueSuratJalan &&
                                delivery.status === "READY" && (
                                  <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => openShipChecklistModal(delivery)}
                                    className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 text-white px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-zinc-900"
                                  >
                                    <ClipboardCheck className="h-3.5 w-3.5" />
                                    Checklist Muat
                                  </button>
                                )}
                              {hasFollowUp && (
                                <button
                                  type="button"
                                  disabled={isPending}
                                  onClick={() => handleCreateFollowUp(delivery.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white/10 px-2.5 py-1.5 text-[11px] font-medium text-zinc-900 hover:bg-zinc-200"
                                >
                                  <CalendarPlus className="h-3.5 w-3.5" />
                                  Susulan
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
                                    title="Batalkan"
                                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1.5 text-[11px] text-red-600 hover:bg-red-50"
                                  >
                                    <XCircle className="h-3.5 w-3.5" />
                                  </button>
                                )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <Pagination
                  totalItems={filteredDeliveries.length}
                  page={deliveryPage}
                  pageSize={deliveryPageSize}
                  onPageChange={setDeliveryPage}
                  onPageSizeChange={setDeliveryPageSize}
                />
              </div>
            );
          })()}
        </section>
      )}

      {/* Sub-tab Stok Material Proyek */}
      {activeTab === "stock" && (
        <section className="space-y-3">
          {projectStocks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-8 text-center">
              <Package className="mx-auto mb-2 h-8 w-8 text-zinc-500" />
              <p className="text-sm font-medium text-zinc-800">
                Belum ada stok material di lokasi proyek
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Stok lokasi proyek otomatis bertambah saat pengiriman dikonfirmasi diterima.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-100 text-xs text-zinc-500">
                  <tr>
                    <th className="w-12 px-4 py-2.5 text-center font-medium">No</th>
                    <th className="px-4 py-2.5 font-medium">SKU</th>
                    <th className="px-4 py-2.5 font-medium">Material</th>
                    <th className="px-4 py-2.5 font-medium">Stok Lokasi</th>
                    <th className="px-4 py-2.5 font-medium">Min. Stok</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {paginateItems(projectStocks, stockPage, stockPageSize).map((s, idx) => (
                    <tr key={s.id}>
                      <td className="px-4 py-2.5 text-center text-xs text-zinc-500">
                        {(stockPage - 1) * stockPageSize + idx + 1}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-zinc-900">
                        {s.sku}
                      </td>
                      <td className="px-4 py-2.5 text-zinc-900">{s.name}</td>
                      <td className="px-4 py-2.5 font-semibold text-zinc-900">
                        {formatQty(s.siteStockQty)} {s.unit}
                      </td>
                      <td className="px-4 py-2.5 text-zinc-500">
                        {formatQty(s.minStock)} {s.unit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination
                totalItems={projectStocks.length}
                page={stockPage}
                pageSize={stockPageSize}
                onPageChange={setStockPage}
                onPageSizeChange={setStockPageSize}
              />
            </div>
          )}
        </section>
      )}

      {/* Sub-tab Alat Kerja (Inventaris) & Pengembalian */}
      {activeTab === "tools" &&
        (() => {
          const toolRows = deliveries
            .filter((d) => d.status === "SHIPPED" || d.status === "RECEIVED")
            .flatMap((d) =>
              d.items
                .filter(
                  (i) =>
                    i.sourceType === "INVENTORY" &&
                    i.dispatchStatus !== "NOT_LOADED"
                )
                .map((item) => {
                  const baseQty = Math.round(
                    item.receivedQty ?? item.loadedQty ?? item.qty
                  );
                  const remaining = Math.max(
                    0,
                    baseQty -
                      (item.returnedQty + item.damagedQty + item.lostQty)
                  );
                  return {
                    delivery: d,
                    item,
                    baseQty,
                    remaining,
                  };
                })
            );

          const totalLoaned = toolRows.reduce((s, r) => s + r.baseQty, 0);
          const totalReturned = toolRows.reduce(
            (s, r) => s + r.item.returnedQty,
            0
          );
          const totalRemaining = toolRows.reduce((s, r) => s + r.remaining, 0);
          const totalIssue = toolRows.reduce(
            (s, r) => s + r.item.damagedQty + r.item.lostQty,
            0
          );

          return (
            <section className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-zinc-200 bg-white p-3.5">
                  <p className="text-[11px] font-medium text-zinc-500">
                    Total Dikirim / Diterima
                  </p>
                  <p className="mt-1 text-xl font-bold text-zinc-900">
                    {totalLoaned}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
                  <p className="text-[11px] font-medium text-emerald-700">
                    Kembali Baik (Masuk Gudang)
                  </p>
                  <p className="mt-1 text-xl font-bold text-emerald-800">
                    {totalReturned}
                  </p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
                  <p className="text-[11px] font-medium text-amber-700">
                    Masih di Lapangan
                  </p>
                  <p className="mt-1 text-xl font-bold text-amber-800">
                    {totalRemaining}
                  </p>
                </div>
                <div
                  className={`rounded-xl border p-3.5 ${
                    totalIssue > 0
                      ? "border-red-200 bg-red-50/60"
                      : "border-zinc-200 bg-white"
                  }`}
                >
                  <p
                    className={`text-[11px] font-medium ${
                      totalIssue > 0 ? "text-red-700" : "text-zinc-500"
                    }`}
                  >
                    Rusak / Hilang (Kurang)
                  </p>
                  <p
                    className={`mt-1 text-xl font-bold ${
                      totalIssue > 0 ? "text-red-800" : "text-zinc-900"
                    }`}
                  >
                    {totalIssue}
                  </p>
                </div>
              </div>

              {toolRows.length === 0 ? (
                <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-8 text-center">
                  <Wrench className="mx-auto mb-2 h-8 w-8 text-zinc-400" />
                  <p className="text-sm font-medium text-zinc-800">
                    Belum ada alat kerja inventaris yang dikirim ke proyek ini
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Saat Surat Jalan berisi alat kerja dikirim (SHIPPED), stok
                    Master Inventaris otomatis terpotong dan muncul di sini.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-zinc-200 bg-zinc-100 text-zinc-600">
                      <tr>
                        <th className="px-4 py-2.5">Alat Kerja</th>
                        <th className="px-4 py-2.5">Surat Jalan</th>
                        <th className="px-4 py-2.5 text-center">Diterima</th>
                        <th className="px-4 py-2.5 text-center">Kembali Baik</th>
                        <th className="px-4 py-2.5 text-center">Rusak</th>
                        <th className="px-4 py-2.5 text-center">Hilang</th>
                        <th className="px-4 py-2.5 text-center">Sisa Proyek</th>
                        <th className="px-4 py-2.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {paginateItems(toolRows, toolPage, toolPageSize).map(({ delivery, item, baseQty, remaining }) => (
                        <tr key={item.id} className="hover:bg-zinc-50/60">
                          <td className="px-4 py-3">
                            <p className="font-medium text-zinc-900">
                              {item.sku} — {item.materialName}
                            </p>
                            {item.returnNote && (
                              <p className="mt-0.5 text-[11px] text-zinc-500">
                                Catatan retur: {item.returnNote}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-zinc-600">
                            <p className="font-medium text-zinc-800">
                              {delivery.deliveryCode}
                            </p>
                            <p className="text-[11px] text-zinc-500">
                              {DELIVERY_STATUS_LABELS[delivery.status]}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-center font-medium text-zinc-900">
                            {baseQty} {item.unit}
                          </td>
                          <td className="px-4 py-3 text-center font-semibold text-emerald-700">
                            {item.returnedQty}
                          </td>
                          <td className="px-4 py-3 text-center font-semibold text-amber-700">
                            {item.damagedQty}
                          </td>
                          <td className="px-4 py-3 text-center font-semibold text-red-600">
                            {item.lostQty}
                          </td>
                          <td className="px-4 py-3 text-center font-semibold text-zinc-900">
                            {remaining}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {delivery.status === "RECEIVED" ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setReturnToolTarget({
                                    deliveryId: delivery.id,
                                    deliveryCode: delivery.deliveryCode,
                                    item,
                                    maxQty: baseQty,
                                  });
                                  setReturnGoodQty(String(item.returnedQty));
                                  setReturnDamagedQty(String(item.damagedQty));
                                  setReturnLostQty(String(item.lostQty));
                                  setReturnNoteInput(item.returnNote ?? "");
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-zinc-800 hover:bg-zinc-100"
                              >
                                <RotateCcw className="h-3 w-3" />
                                Catat Retur
                              </button>
                            ) : (
                              <span className="text-[11px] text-zinc-400">
                                Menunggu diterima
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <Pagination
                    totalItems={toolRows.length}
                    page={toolPage}
                    pageSize={toolPageSize}
                    onPageChange={setToolPage}
                    onPageSizeChange={setToolPageSize}
                  />
                </div>
              )}
            </section>
          );
        })()}

      {/* Sub-tab Riwayat Mutasi Stok */}
      {activeTab === "movements" && (
        <section className="space-y-3">
          {movements.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-8 text-center">
              <History className="mx-auto mb-2 h-8 w-8 text-zinc-500" />
              <p className="text-sm font-medium text-zinc-800">
                Belum ada riwayat mutasi stok
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-200 bg-zinc-100 text-zinc-500">
                  <tr>
                    <th className="w-10 px-4 py-2.5 text-center">No</th>
                    <th className="px-4 py-2.5">Waktu</th>
                    <th className="px-4 py-2.5">Material</th>
                    <th className="px-4 py-2.5">Scope / Tipe</th>
                    <th className="px-4 py-2.5">Qty</th>
                    <th className="px-4 py-2.5">Saldo</th>
                    <th className="px-4 py-2.5">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {paginateItems(movements, movementPage, movementPageSize).map((mv, idx) => (
                    <tr key={mv.id}>
                      <td className="px-4 py-2 text-center text-zinc-500">
                        {(movementPage - 1) * movementPageSize + idx + 1}
                      </td>
                      <td className="px-4 py-2 text-zinc-500">
                        {formatDateTimeId(mv.createdAt)}
                      </td>
                      <td className="px-4 py-2 text-zinc-800">
                        {mv.sku} — {mv.materialName}
                      </td>
                      <td className="px-4 py-2 text-zinc-700">
                        {mv.scope === "CENTRAL" ? "Gudang Pusat" : "Lokasi Proyek"} ·{" "}
                        {STOCK_MOVEMENT_TYPE_LABELS[mv.type]}
                      </td>
                      <td className="px-4 py-2 font-medium text-zinc-900">
                        {formatQty(mv.qty)} {mv.unit}
                      </td>
                      <td className="px-4 py-2 text-zinc-700">
                        {formatQty(mv.stockAfter)} {mv.unit}
                      </td>
                      <td className="px-4 py-2 text-zinc-500">
                        {mv.referenceNote ?? "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination
                totalItems={movements.length}
                page={movementPage}
                pageSize={movementPageSize}
                onPageChange={setMovementPage}
                onPageSizeChange={setMovementPageSize}
              />
            </div>
          )}
        </section>
      )}

      {/* Modal Detail Surat Jalan & Penerimaan Barang */}
      {(() => {
        const detailDelivery = detailDeliveryId
          ? deliveries.find((d) => d.id === detailDeliveryId) ?? null
          : null;
        const docPhotos = detailDelivery
          ? attachments.filter(
              (a) =>
                a.entityType === "DELIVERY_DOC" &&
                a.entityId === detailDelivery.id
            )
          : [];

        return (
          <Modal
            open={Boolean(detailDelivery)}
            onClose={() => {
              setDetailDeliveryId(null);
              setFeedback(null);
            }}
            title={`Detail ${detailDelivery?.deliveryCode ?? ""}`}
            subtitle={
              detailDelivery
                ? `${DELIVERY_STATUS_LABELS[detailDelivery.status]} · Jadwal ${formatDateId(detailDelivery.scheduledDate)}${detailDelivery.loadingSlot ? ` · Slot ${detailDelivery.loadingSlot}` : ""}`
                : undefined
            }
            size="3xl"
          >
            {detailDelivery && (
              <div className="space-y-4">
                {feedback?.type === "error" && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                  >
                    {feedback.message}
                  </div>
                )}
                <div className="grid gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs sm:grid-cols-3">
                  <div>
                    <span className="text-zinc-500">Driver:</span>{" "}
                    <span className="text-zinc-900">
                      {detailDelivery.driverName ?? "Belum ditetapkan"}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500">Plat Nomor:</span>{" "}
                    <span className="text-zinc-900">
                      {detailDelivery.vehiclePlate ?? "-"}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500">Gate Pass:</span>{" "}
                    <span className="text-zinc-900">
                      {GATE_PASS_STATUS_LABELS[detailDelivery.gatePassStatus]}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  {detailDelivery.items.map((item) => {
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
                      receivedQty: String(item.loadedQty ?? item.qty),
                      condition: "OK" as DeliveryItemCondition,
                      note: "",
                    };

                    return (
                      <div
                        key={item.id}
                        className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-medium text-zinc-900">
                                <span className="font-mono text-xs text-zinc-900">
                                  {item.sku}
                                </span>{" "}
                                — {item.materialName}
                              </p>
                              <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-700">
                                {DELIVERY_ITEM_SOURCE_LABELS[item.sourceType]}
                              </span>
                              {item.dispatchStatus === "NOT_LOADED" && (
                                <span className="rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-medium text-red-600">
                                  Tidak Dibawa (Belum Terkirim)
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-zinc-500">
                              Rencana: {formatQty(item.qty)} {item.unit}
                              {item.loadedQty !== null &&
                                item.dispatchStatus !== "NOT_LOADED" &&
                                ` · Dibawa: ${formatQty(item.loadedQty)} ${item.unit}`}
                              {" · "}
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

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="space-y-2 rounded-lg border border-zinc-200 bg-white p-2.5">
                            <p className="text-[11px] font-semibold text-zinc-700">
                              Foto Kirim — {dispatchPhotos.length}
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
                                      className="h-14 w-14 rounded-md border border-zinc-300 object-cover"
                                      loading="lazy"
                                    />
                                  </a>
                                ))}
                              </div>
                            )}
                            {canManageWarehouse &&
                              detailDelivery.status !== "RECEIVED" &&
                              detailDelivery.status !== "CANCELLED" && (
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

                          <div className="space-y-2 rounded-lg border border-zinc-200 bg-white p-2.5">
                            <p className="text-[11px] font-semibold text-zinc-700">
                              Foto Terima — {receiptPhotos.length}
                              {requirePhotoPerDeliveryItem &&
                                detailDelivery.status === "SHIPPED" &&
                                item.dispatchStatus !== "NOT_LOADED" &&
                                receiptPhotos.length === 0 && (
                                  <span className="ml-1 text-red-600">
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
                                      className="h-14 w-14 rounded-md border border-zinc-300 object-cover"
                                      loading="lazy"
                                    />
                                  </a>
                                ))}
                              </div>
                            )}
                            {canReceive &&
                              detailDelivery.status === "SHIPPED" &&
                              item.dispatchStatus !== "NOT_LOADED" && (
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

                        {canReceive &&
                          detailDelivery.status === "SHIPPED" &&
                          item.dispatchStatus !== "NOT_LOADED" && (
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
                                className="w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900"
                              />
                              <select
                                value={recInput.condition}
                                onChange={(e) =>
                                  updateReceiveField(item.id, {
                                    condition: e.target
                                      .value as DeliveryItemCondition,
                                  })
                                }
                                className="w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900"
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
                                className="w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900"
                              />
                            </div>
                          )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {docPhotos.map((p) => (
                      <a
                        key={p.id}
                        href={`/api/files/${p.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded border border-zinc-300 px-2 py-1 text-[11px] text-zinc-700 hover:bg-zinc-100"
                      >
                        Dokumen SJ
                      </a>
                    ))}
                    {canReceive && detailDelivery.status === "SHIPPED" && (
                      <PhotoUploader
                        projectId={projectId}
                        entityType="DELIVERY_DOC"
                        entityId={detailDelivery.id}
                        allowedStages={["RECEIPT"]}
                        compact
                        buttonLabel="Foto Dokumen SJ (Opsional)"
                        onUploaded={() => router.refresh()}
                      />
                    )}
                  </div>

                  {canReceive && detailDelivery.status === "SHIPPED" && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleReceiveDelivery(detailDelivery)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-400 disabled:opacity-50"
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
            )}
          </Modal>
        );
      })()}

      {/* Modal Mutasi Stok Proyek */}
      <Modal
        open={showStockModal}
        onClose={() => {
          setShowStockModal(false);
          setFeedback(null);
        }}
        title="Mutasi Stok Lokasi Proyek"
        size="md"
      >
        <form onSubmit={handleAdjustProjectStock} className="space-y-4">
          {feedback?.type === "error" && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {feedback.message}
            </div>
          )}
          <div className="space-y-3">
            <select
              value={adjMaterialId}
              onChange={(e) => setAdjMaterialId(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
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
                className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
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
                className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
              />
            </div>
            <input
              type="text"
              required
              minLength={2}
              value={adjNote}
              onChange={(e) => setAdjNote(e.target.value)}
              placeholder="Mis. Pemakaian partisi zona kasir"
              className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowStockModal(false)}
              className="rounded-lg border border-zinc-300 px-3.5 py-2 text-xs text-zinc-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-lg bg-zinc-900 text-white px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-900"
            >
              Simpan
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Terbitkan Surat Jalan (Orang Gudang) */}
      <Modal
        open={Boolean(issueModalDelivery && canIssueSuratJalan)}
        onClose={() => {
          setIssueModalDelivery(null);
          setFeedback(null);
        }}
        title={`Buat Surat Jalan — ${issueModalDelivery?.deliveryCode ?? ""}`}
        subtitle="Lengkapi data driver & kendaraan untuk menerbitkan Surat Jalan resmi dari jadwal PM."
      >
        {issueModalDelivery && (
          <form onSubmit={handleIssueSuratJalan} className="space-y-4">
            {feedback?.type === "error" && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {feedback.message}
              </div>
            )}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-700">
                Nama Driver
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={issueDriverName}
                onChange={(e) => setIssueDriverName(e.target.value)}
                placeholder="Mis. Pak Slamet"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-700">
                Plat Nomor Kendaraan
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={issueVehiclePlate}
                onChange={(e) => setIssueVehiclePlate(e.target.value)}
                placeholder="B 1234 XYZ"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm uppercase text-zinc-900 placeholder:normal-case focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-700">
                Status Gate Pass
              </label>
              <select
                value={issueGatePass}
                onChange={(e) =>
                  setIssueGatePass(e.target.value as GatePassStatus)
                }
                className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              >
                {GATE_PASS_STATUSES.map((g) => (
                  <option key={g} value={g}>
                    {GATE_PASS_STATUS_LABELS[g]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-700">
                Catatan Gudang (Opsional)
              </label>
              <input
                type="text"
                value={issueNotes}
                onChange={(e) => setIssueNotes(e.target.value)}
                placeholder="Catatan muat / armada..."
                className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIssueModalDelivery(null)}
                className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-medium text-zinc-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 text-white px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-900 disabled:opacity-60"
              >
                {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Terbitkan Surat Jalan
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal Checklist Muat Hari-H */}
      <Modal
        open={Boolean(shipModalDelivery && canIssueSuratJalan)}
        onClose={() => {
          setShipModalDelivery(null);
          setFeedback(null);
        }}
        title={`Checklist Muat Hari-H — ${shipModalDelivery?.deliveryCode ?? ""}`}
        subtitle="Centang barang yang benar-benar dibawa. Barang yang tidak dicentang tetap berstatus belum terkirim."
        size="2xl"
      >
        {shipModalDelivery && (
          <form onSubmit={handleConfirmShip} className="space-y-4">
            {feedback?.type === "error" && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {feedback.message}
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="min-w-0 space-y-1">
                <label className="block text-xs font-medium text-zinc-700">
                  Nama Driver
                </label>
                <input
                  type="text"
                  value={shipDriverName}
                  onChange={(e) => setShipDriverName(e.target.value)}
                  placeholder="Nama driver / kurir"
                  className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <div className="min-w-0 space-y-1">
                <label className="block text-xs font-medium text-zinc-700">
                  Plat Nomor Kendaraan
                </label>
                <input
                  type="text"
                  value={shipVehiclePlate}
                  onChange={(e) => setShipVehiclePlate(e.target.value)}
                  placeholder="B 1234 XYZ"
                  className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <div className="min-w-0 space-y-1">
                <label className="block text-xs font-medium text-zinc-700">
                  Status Gate Pass
                </label>
                <select
                  value={shipGatePass}
                  onChange={(e) =>
                    setShipGatePass(e.target.value as GatePassStatus)
                  }
                  className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                >
                  {GATE_PASS_STATUSES.map((g) => (
                    <option key={g} value={g}>
                      {GATE_PASS_STATUS_LABELS[g]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="min-w-0 space-y-1">
                <label className="block text-xs font-medium text-zinc-700">
                  Catatan Keberangkatan
                </label>
                <input
                  type="text"
                  value={shipNotes}
                  onChange={(e) => setShipNotes(e.target.value)}
                  placeholder="Catatan tambahan..."
                  className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-zinc-800">
                Checklist Barang yang Dibawa ({shipModalDelivery.items.length})
              </p>
              {shipModalDelivery.items.map((item) => {
                const workshopLocked =
                  item.sourceType === "WORKSHOP" &&
                  item.workshopStatus !== "READY_TO_SHIP";
                const entry = shipChecklist[item.id] ?? {
                  isLoaded: !workshopLocked,
                  loadedQty: workshopLocked ? "0" : String(item.qty),
                  dispatchNote: "",
                };

                return (
                  <div
                    key={item.id}
                    className={`space-y-2 rounded-lg border p-3 ${
                      entry.isLoaded
                        ? "border-zinc-200 bg-zinc-50"
                        : "border-red-200 bg-red-50"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-xs font-medium text-zinc-900">
                        <input
                          type="checkbox"
                          disabled={workshopLocked}
                          checked={entry.isLoaded}
                          onChange={(e) =>
                            setShipChecklist((prev) => ({
                              ...prev,
                              [item.id]: {
                                ...entry,
                                isLoaded: e.target.checked,
                                loadedQty: e.target.checked
                                  ? String(item.qty)
                                  : "0",
                              },
                            }))
                          }
                          className="h-4 w-4 rounded border-zinc-300 bg-white accent-zinc-900"
                        />
                        <span>
                          <span className="font-mono text-zinc-900">
                            {item.sku}
                          </span>{" "}
                          — {item.materialName}
                        </span>
                      </label>
                      <span className="text-[11px] text-zinc-500">
                        Rencana: {formatQty(item.qty)} {item.unit}
                      </span>
                    </div>

                    {workshopLocked && (
                      <p className="text-[11px] text-zinc-900">
                        Item workshop masih berstatus{" "}
                        {item.workshopStatus
                          ? WORKSHOP_ITEM_STATUS_LABELS[item.workshopStatus]
                          : "-"}{" "}
                        (belum divalidasi Siap Kirim oleh PM).
                      </p>
                    )}

                    <div className="grid gap-2 sm:grid-cols-12">
                      <div className="min-w-0 sm:col-span-4">
                        <label className="mb-1 block text-[11px] text-zinc-500">
                          Qty Bawa ({item.unit})
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={item.qty}
                          step="0.01"
                          disabled={!entry.isLoaded || workshopLocked}
                          value={entry.loadedQty}
                          onChange={(e) =>
                            setShipChecklist((prev) => ({
                              ...prev,
                              [item.id]: {
                                ...entry,
                                loadedQty: e.target.value,
                              },
                            }))
                          }
                          className="w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 disabled:opacity-50"
                        />
                      </div>
                      <div className="min-w-0 sm:col-span-8">
                        <label className="mb-1 block text-[11px] text-zinc-500">
                          Catatan / Alasan Jika Tidak Dibawa
                        </label>
                        <input
                          type="text"
                          value={entry.dispatchNote}
                          onChange={(e) =>
                            setShipChecklist((prev) => ({
                              ...prev,
                              [item.id]: {
                                ...entry,
                                dispatchNote: e.target.value,
                              },
                            }))
                          }
                          placeholder={
                            entry.isLoaded
                              ? "Opsional"
                              : "Mis. Truk penuh / tertinggal"
                          }
                          className="w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShipModalDelivery(null)}
                className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-medium text-zinc-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 text-white px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-900 disabled:opacity-60"
              >
                {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Konfirmasi Kirim (SHIPPED)
              </button>
            </div>
          </form>
        )}
      </Modal>
      {/* Modal Catat Pengembalian Alat Kerja Inventaris */}
      <Modal
        open={Boolean(returnToolTarget)}
        onClose={() => {
          setReturnToolTarget(null);
          setFeedback(null);
        }}
        title="Catat Pengembalian Alat Kerja"
        subtitle={
          returnToolTarget
            ? `${returnToolTarget.item.sku} — ${returnToolTarget.item.materialName} (${returnToolTarget.deliveryCode})`
            : undefined
        }
        size="lg"
      >
        {returnToolTarget && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setFeedback(null);
              const target = returnToolTarget;
              startTransition(async () => {
                const res = await returnInventoryToolAction({
                  projectId,
                  deliveryItemId: target.item.id,
                  returnedQty: Number(returnGoodQty || 0),
                  damagedQty: Number(returnDamagedQty || 0),
                  lostQty: Number(returnLostQty || 0),
                  returnNote: returnNoteInput,
                });
                if (!res.success) {
                  setFeedback({
                    type: "error",
                    message: res.error ?? "Gagal mencatat pengembalian alat.",
                  });
                  return;
                }
                setReturnToolTarget(null);
                setFeedback({
                  type: "success",
                  message:
                    "Pengembalian alat kerja berhasil dicatat dan stok inventaris diperbarui.",
                });
                router.refresh();
              });
            }}
            className="space-y-4"
          >
            {feedback?.type === "error" && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {feedback.message}
              </div>
            )}
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-700">
              Total diterima di proyek:{" "}
              <span className="font-semibold text-zinc-900">
                {returnToolTarget.maxQty} {returnToolTarget.item.unit}
              </span>
              . Qty kembali baik akan otomatis menambah stok tersedia di Master
              Inventaris.
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-emerald-700">
                  Kembali Baik
                </label>
                <input
                  type="number"
                  min={0}
                  max={returnToolTarget.maxQty}
                  required
                  value={returnGoodQty}
                  onChange={(e) => setReturnGoodQty(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-amber-700">
                  Rusak
                </label>
                <input
                  type="number"
                  min={0}
                  max={returnToolTarget.maxQty}
                  required
                  value={returnDamagedQty}
                  onChange={(e) => setReturnDamagedQty(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-red-700">
                  Hilang / Kurang
                </label>
                <input
                  type="number"
                  min={0}
                  max={returnToolTarget.maxQty}
                  required
                  value={returnLostQty}
                  onChange={(e) => setReturnLostQty(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Catatan Pengembalian (Opsional)
              </label>
              <textarea
                rows={3}
                value={returnNoteInput}
                onChange={(e) => setReturnNoteInput(e.target.value)}
                placeholder="Mis. 1 unit kabel putus / 1 unit tertinggal di gudang mall..."
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReturnToolTarget(null)}
                className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
              >
                {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Simpan Pengembalian
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
