"use client";
/* eslint-disable @next/next/no-img-element */

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  ImageIcon,
  Loader2,
  PackageSearch,
  Plus,
  Search,
  Trash2,
  Upload,
  Wrench,
  X,
} from "lucide-react";
import {
  copyMaterialSpecsAction,
  createMaterialRequestAction,
  createMaterialSpecAction,
  deleteMaterialRequestAction,
  deleteMaterialSpecAction,
  updateMaterialRequestStatusAction,
  updateMaterialSpecStatusAction,
} from "@/app/actions/preparing";
import { ImagePreviewModal } from "@/components/shared/ImagePreviewModal";
import { Modal } from "@/components/shared/Modal";
import { paginateItems, Pagination } from "@/components/shared/Pagination";
import { PhotoUploader } from "@/components/shared/PhotoUploader";
import {
  DELIVERY_STATUS_LABELS,
  MANAGER_ROLES,
  MATERIAL_ORDER_STATUSES,
  MATERIAL_ORDER_STATUS_LABELS,
  MATERIAL_REQUEST_STATUS_LABELS,
  MATERIAL_REQUEST_TYPE_LABELS,
  type DeliveryStatus,
  type MaterialOrderStatus,
  type MaterialRequestStatus,
  type MaterialRequestType,
  type UserRole,
} from "@/lib/constants";
import { formatQty } from "@/lib/formatters";

export interface MaterialSpecRow {
  id: string;
  category: string;
  itemName: string;
  brand: string | null;
  code: string | null;
  specification: string;
  locationArea: string | null;
  supplier: string | null;
  pic: string | null;
  qty: number | null;
  unit: string | null;
  price: number | null;
  sampleStatus: string | null;
  orderStatus: MaterialOrderStatus;
  note: string | null;
}

export interface MaterialRequestRow {
  id: string;
  category: string;
  requestType: MaterialRequestType;
  inventoryItemId: string | null;
  itemName: string;
  qty: number;
  unit: string;
  note: string | null;
  status: MaterialRequestStatus;
  requestedById: string;
  requestedByName: string;
  doQty: number;
  doLatestStatus: DeliveryStatus | null;
  doLatestCode: string | null;
}

export interface ReferenceProjectOption {
  id: string;
  name: string;
  mallName: string;
  specCount: number;
}

export interface InventoryToolOption {
  id: string;
  code: string;
  name: string;
  unit: string;
  qty: number;
}

export interface MaterialSpecAttachment {
  id: string;
  entityId: string;
  caption: string | null;
}

interface PreparingMaterialPanelProps {
  projectId: string;
  userId: string;
  userRole: UserRole;
  initialTab?: "spec" | "request";
  specs: MaterialSpecRow[];
  specAttachments: MaterialSpecAttachment[];
  requests: MaterialRequestRow[];
  referenceProjects: ReferenceProjectOption[];
  inventoryTools: InventoryToolOption[];
  requestCategoryOptions: string[];
  unitOptions: string[];
}

const ORDER_BADGE: Record<MaterialOrderStatus, string> = {
  NEED_ORDER: "bg-red-50 text-red-700 border-red-200",
  ORDERED: "bg-amber-50 text-amber-800 border-amber-200",
  PARTIAL: "bg-zinc-100 text-zinc-800 border-zinc-300",
  READY_SITE: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

const REQUEST_BADGE: Record<MaterialRequestStatus, string> = {
  PROPOSED: "bg-amber-50 text-amber-800 border-amber-200",
  APPROVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REJECTED: "bg-red-50 text-red-700 border-red-200",
};

function getSampleBadgeClass(status: string): string {
  const s = status.toLowerCase();
  if (s.includes("not use") || s.includes("reject")) {
    return "bg-red-50 text-red-700 border-red-200";
  }
  if (s.includes("approved") || s.includes("done")) {
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
  return "bg-zinc-100 text-zinc-700 border-zinc-200";
}

function splitNoteUrl(note: string | null): {
  text: string | null;
  url: string | null;
} {
  if (!note) return { text: null, url: null };
  const match = note.match(/https?:\/\/\S+/i);
  if (!match) return { text: note, url: null };
  const url = match[0];
  const rest = note.replace(url, "").trim();
  return { text: rest || null, url };
}

export function PreparingMaterialPanel({
  projectId,
  userId,
  userRole,
  initialTab = "spec",
  specs,
  specAttachments,
  requests,
  referenceProjects,
  inventoryTools,
  requestCategoryOptions,
  unitOptions,
}: PreparingMaterialPanelProps) {
  const router = useRouter();
  const isManager = MANAGER_ROLES.includes(userRole);
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<"request" | "spec">(initialTab);
  const [prevInitialTab, setPrevInitialTab] = useState<"request" | "spec">(
    initialTab
  );
  if (prevInitialTab !== initialTab) {
    setPrevInitialTab(initialTab);
    setActiveTab(initialTab);
  }
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Material List (PM) state
  const [showAddSpecForm, setShowAddSpecForm] = useState(false);
  const [specQuery, setSpecQuery] = useState("");
  const [specCatFilter, setSpecCatFilter] = useState("ALL");
  const [specPage, setSpecPage] = useState(1);
  const [specPageSize, setSpecPageSize] = useState(10);
  const [previewSpecId, setPreviewSpecId] = useState<string | null>(null);
  const [specCategory, setSpecCategory] = useState("Flooring");
  const [specItemName, setSpecItemName] = useState("");
  const [specBrand, setSpecBrand] = useState("");
  const [specDetail, setSpecDetail] = useState("");
  const [specLocationArea, setSpecLocationArea] = useState("");
  const [specSupplier, setSpecSupplier] = useState("");
  const [specQty, setSpecQty] = useState("");
  const [specUnit, setSpecUnit] = useState(unitOptions[0] ?? "pcs");
  const [specPrice, setSpecPrice] = useState("");
  const [specSampleStatus, setSpecSampleStatus] = useState("");
  const [specStatus, setSpecStatus] =
    useState<MaterialOrderStatus>("NEED_ORDER");
  const [specNote, setSpecNote] = useState("");
  const [copySourceId, setCopySourceId] = useState(
    referenceProjects[0]?.id ?? ""
  );
  const specFileRef = useRef<HTMLInputElement>(null);

  // Propose Kebutuhan (SPV) state
  const [showAddRequestModal, setShowAddRequestModal] = useState(false);
  const [reqPage, setReqPage] = useState(1);
  const [reqPageSize, setReqPageSize] = useState(10);
  const [reqType, setReqType] = useState<MaterialRequestType>("MATERIAL");
  const [reqCategory, setReqCategory] = useState(
    requestCategoryOptions[0] ?? "Partisi"
  );
  const [reqInventoryId, setReqInventoryId] = useState(
    inventoryTools[0]?.id ?? ""
  );
  const [reqItemName, setReqItemName] = useState("");
  const [reqQty, setReqQty] = useState("1");
  const [reqUnit, setReqUnit] = useState(unitOptions[0] ?? "pcs");
  const [reqNote, setReqNote] = useState("");
  const reqFileRef = useRef<HTMLInputElement>(null);

  const specSummary = useMemo(() => {
    let needOrder = 0;
    let ordered = 0;
    let readySite = 0;
    for (const s of specs) {
      if (s.orderStatus === "NEED_ORDER") needOrder++;
      else if (s.orderStatus === "ORDERED" || s.orderStatus === "PARTIAL")
        ordered++;
      else if (s.orderStatus === "READY_SITE") readySite++;
    }
    return { total: specs.length, needOrder, ordered, readySite };
  }, [specs]);

  const specCategories = useMemo(() => {
    const set = new Set<string>();
    for (const s of specs) {
      if (s.category) set.add(s.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [specs]);

  const filteredSpecs = useMemo(() => {
    const q = specQuery.trim().toLowerCase();
    return specs.filter((s) => {
      if (specCatFilter !== "ALL" && s.category !== specCatFilter) {
        return false;
      }
      if (!q) return true;
      return (
        s.itemName.toLowerCase().includes(q) ||
        (s.brand ?? "").toLowerCase().includes(q) ||
        (s.code ?? "").toLowerCase().includes(q) ||
        s.specification.toLowerCase().includes(q) ||
        (s.locationArea ?? "").toLowerCase().includes(q) ||
        (s.supplier ?? "").toLowerCase().includes(q)
      );
    });
  }, [specs, specQuery, specCatFilter]);

  const paginatedSpecs = useMemo(
    () => paginateItems(filteredSpecs, specPage, specPageSize),
    [filteredSpecs, specPage, specPageSize]
  );

  const previewSpec = useMemo(
    () =>
      previewSpecId
        ? specs.find((s) => s.id === previewSpecId) ?? null
        : null,
    [specs, previewSpecId]
  );

  const previewPhotos = useMemo(
    () =>
      previewSpec
        ? specAttachments
            .filter((a) => a.entityId === previewSpec.id)
            .map((p) => ({
              id: p.id,
              src: `/api/files/${p.id}`,
              caption: p.caption,
            }))
        : [],
    [previewSpec, specAttachments]
  );

  const paginatedRequests = useMemo(
    () => paginateItems(requests, reqPage, reqPageSize),
    [requests, reqPage, reqPageSize]
  );

  const groupedRequests = useMemo(() => {
    const map = new Map<string, MaterialRequestRow[]>();
    for (const r of paginatedRequests) {
      const existing = map.get(r.category) ?? [];
      existing.push(r);
      map.set(r.category, existing);
    }
    return Array.from(map.entries());
  }, [paginatedRequests]);

  function handleCreateSpec(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createMaterialSpecAction({
        projectId,
        category: specCategory,
        itemName: specItemName,
        brand: specBrand || null,
        code: specDetail || null,
        specification: specDetail || specItemName,
        locationArea: specLocationArea || null,
        supplier: specSupplier || null,
        qty: specQty || null,
        unit: specQty ? specUnit : null,
        price: specPrice || null,
        sampleStatus: specSampleStatus || null,
        orderStatus: specStatus,
        note: specNote,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menambah item Material List.",
        });
        return;
      }
      setSpecItemName("");
      setSpecBrand("");
      setSpecDetail("");
      setSpecLocationArea("");
      setSpecSupplier("");
      setSpecQty("");
      setSpecPrice("");
      setSpecSampleStatus("");
      setSpecNote("");
      setShowAddSpecForm(false);
      setFeedback({
        type: "success",
        message: "Item Material List berhasil ditambahkan.",
      });
      router.refresh();
    });
  }

  function handleCopySpecs() {
    if (!copySourceId) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await copyMaterialSpecsAction({
        projectId,
        sourceProjectId: copySourceId,
      });
      if (!res.success || !res.data) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menyalin Material List.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: `${res.data.copiedCount} item Material List berhasil disalin dari proyek referensi.`,
      });
      router.refresh();
    });
  }

  function handleSpecStatusChange(specId: string, orderStatus: MaterialOrderStatus) {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateMaterialSpecStatusAction({
        projectId,
        specId,
        orderStatus,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal mengubah status order.",
        });
        return;
      }
      router.refresh();
    });
  }

  function handleDeleteSpec(specId: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteMaterialSpecAction({ projectId, specId });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menghapus item Material List.",
        });
        return;
      }
      router.refresh();
    });
  }

  async function handleExcelUpload(
    importType: "spec" | "request",
    file: File | undefined
  ) {
    if (!file) return;
    setFeedback(null);
    const fd = new FormData();
    fd.append("projectId", projectId);
    fd.append("importType", importType);
    fd.append("file", file);

    try {
      const res = await fetch("/api/imports/preparing", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as {
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setFeedback({
          type: "error",
          message: json.error ?? "Gagal import file Excel.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: json.message ?? "Import Excel berhasil.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Terjadi kesalahan jaringan saat mengunggah file Excel.",
      });
    } finally {
      if (specFileRef.current) specFileRef.current.value = "";
      if (reqFileRef.current) reqFileRef.current.value = "";
    }
  }

  function handleCreateRequest(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createMaterialRequestAction({
        projectId,
        category: reqCategory,
        requestType: reqType,
        inventoryItemId: reqType === "TOOL" ? reqInventoryId : null,
        itemName: reqType === "MATERIAL" ? reqItemName : "",
        qty: reqQty,
        unit: reqUnit,
        note: reqNote,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal mengajukan kebutuhan.",
        });
        return;
      }
      setReqItemName("");
      setReqQty("1");
      setReqNote("");
      setShowAddRequestModal(false);
      setFeedback({
        type: "success",
        message:
          reqType === "TOOL"
            ? "Pengajuan alat kerja otomatis disetujui (tanpa perlu persetujuan PM)."
            : "Kebutuhan bahan berhasil diajukan (menunggu persetujuan PM).",
      });
      router.refresh();
    });
  }

  function handleRequestStatus(
    requestId: string,
    status: MaterialRequestStatus
  ) {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateMaterialRequestStatusAction({
        projectId,
        requestId,
        status,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal memperbarui status pengajuan.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message:
          status === "APPROVED"
            ? "Pengajuan bahan disetujui."
            : "Pengajuan bahan ditolak.",
      });
      router.refresh();
    });
  }

  function handleDeleteRequest(requestId: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteMaterialRequestAction({ projectId, requestId });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menghapus pengajuan.",
        });
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {activeTab === "spec" ? (
            <>
              <FileSpreadsheet className="h-5 w-5 text-amber-600" />
              <h2 className="text-base font-semibold text-zinc-900">
                Material List (PM) · {specs.length} item
              </h2>
            </>
          ) : (
            <>
              <Wrench className="h-5 w-5 text-amber-600" />
              <h2 className="text-base font-semibold text-zinc-900">
                Propose Kebutuhan Bahan &amp; Alat · {requests.length} item
              </h2>
            </>
          )}
        </div>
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

      {activeTab === "spec" ? (
        <div className="space-y-4">
          {/* Ringkasan KPI Material List */}
          {specs.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-zinc-200 bg-white px-4 py-3">
                <p className="text-[11px] font-medium text-zinc-500">
                  Total Item
                </p>
                <p className="mt-0.5 text-xl font-bold text-zinc-900">
                  {specSummary.total}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white px-4 py-3">
                <p className="text-[11px] font-medium text-zinc-500">
                  Belum Order
                </p>
                <p className="mt-0.5 text-xl font-bold text-red-700">
                  {specSummary.needOrder}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white px-4 py-3">
                <p className="text-[11px] font-medium text-zinc-500">
                  Proses Order
                </p>
                <p className="mt-0.5 text-xl font-bold text-amber-700">
                  {specSummary.ordered}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white px-4 py-3">
                <p className="text-[11px] font-medium text-zinc-500">
                  Siap di Lokasi
                </p>
                <p className="mt-0.5 text-xl font-bold text-emerald-700">
                  {specSummary.readySite}
                </p>
              </div>
            </div>
          )}

          {/* Toolbar Copy + Template Excel + Tambah Item */}
          {isManager && (
            <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddSpecForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
                >
                  {showAddSpecForm ? (
                    <>
                      <X className="h-3.5 w-3.5" />
                      Tutup Form
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" />
                      Tambah Item
                    </>
                  )}
                </button>
                {referenceProjects.length > 0 && (
                  <>
                    <select
                      value={copySourceId}
                      onChange={(e) => setCopySourceId(e.target.value)}
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                    >
                      {referenceProjects.map((rp) => (
                        <option key={rp.id} value={rp.id}>
                          {rp.name} ({rp.specCount} item)
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleCopySpecs}
                      disabled={isPending || !copySourceId}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-60"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy dari Proyek
                    </button>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`/api/exports/projects/${projectId}/preparing-template?type=spec`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  Template Excel
                </a>
                <input
                  ref={specFileRef}
                  type="file"
                  accept=".xlsx"
                  className="hidden"
                  onChange={(e) =>
                    handleExcelUpload("spec", e.target.files?.[0])
                  }
                />
                <button
                  type="button"
                  onClick={() => specFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-100"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Import Excel
                </button>
              </div>
            </div>
          )}

          {/* Modal Tambah Material List */}
          <Modal
            open={isManager && showAddSpecForm}
            onClose={() => {
              setShowAddSpecForm(false);
              setFeedback(null);
            }}
            title="Tambah Item Material Specification"
            subtitle="Tambahkan detail material specification ke daftar Material List proyek."
            size="3xl"
          >
            <form onSubmit={handleCreateSpec} className="space-y-4">
              {feedback?.type === "error" && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {feedback.message}
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <input
                  type="text"
                  required
                  value={specCategory}
                  onChange={(e) => setSpecCategory(e.target.value)}
                  placeholder="Category (Flooring / Laminate)"
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
                <input
                  type="text"
                  required
                  value={specItemName}
                  onChange={(e) => setSpecItemName(e.target.value)}
                  placeholder="Description (Floor Tile TL-01)"
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
                <input
                  type="text"
                  value={specBrand}
                  onChange={(e) => setSpecBrand(e.target.value)}
                  placeholder="Brand (Garuda / AICA / TACO)"
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
                <input
                  type="text"
                  required
                  value={specDetail}
                  onChange={(e) => setSpecDetail(e.target.value)}
                  placeholder="Code / Spesifikasi"
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
                <input
                  type="text"
                  value={specLocationArea}
                  onChange={(e) => setSpecLocationArea(e.target.value)}
                  placeholder="Location / Area"
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
                <input
                  type="text"
                  value={specSupplier}
                  onChange={(e) => setSpecSupplier(e.target.value)}
                  placeholder="Supplier"
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min={0.01}
                    step="0.01"
                    value={specQty}
                    onChange={(e) => setSpecQty(e.target.value)}
                    placeholder="QTY"
                    className="w-20 rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={specUnit}
                    onChange={(e) => setSpecUnit(e.target.value)}
                    placeholder="Unit"
                    className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                  />
                </div>
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={specPrice}
                  onChange={(e) => setSpecPrice(e.target.value)}
                  placeholder="Price (opsional)"
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
                <input
                  type="text"
                  value={specSampleStatus}
                  onChange={(e) => setSpecSampleStatus(e.target.value)}
                  placeholder="Sample Status (Approved/done)"
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
                <select
                  value={specStatus}
                  onChange={(e) =>
                    setSpecStatus(e.target.value as MaterialOrderStatus)
                  }
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                >
                  {MATERIAL_ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {MATERIAL_ORDER_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
                <textarea
                  rows={2}
                  value={specNote}
                  onChange={(e) => setSpecNote(e.target.value)}
                  placeholder="Notes / Link Referensi"
                  className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none sm:col-span-2 lg:col-span-3"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddSpecForm(false)}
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
                  Simpan Item
                </button>
              </div>
            </form>
          </Modal>

          {/* Search & Filter Category Material List */}
          {specs.length > 0 && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="search"
                  value={specQuery}
                  onChange={(e) => {
                    setSpecQuery(e.target.value);
                    setSpecPage(1);
                  }}
                  placeholder="Cari description, brand, code, area, atau supplier..."
                  className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-xs text-zinc-900 placeholder:text-zinc-500 focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <select
                value={specCatFilter}
                onChange={(e) => {
                  setSpecCatFilter(e.target.value);
                  setSpecPage(1);
                }}
                className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
              >
                <option value="ALL">Semua Category ({specs.length})</option>
                {specCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Empty / Data Material List */}
          {filteredSpecs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-10 text-center">
              <PackageSearch className="mx-auto mb-3 h-8 w-8 text-zinc-400" />
              <p className="text-sm font-medium text-zinc-800">
                {specs.length === 0
                  ? "Belum ada Material List pada proyek ini"
                  : "Tidak ada item yang cocok dengan pencarian"}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {specs.length === 0
                  ? "Klik Tambah Item, copy dari proyek sebelumnya, atau import dari Excel Material Specification."
                  : "Coba ubah kata kunci atau filter category."}
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table (Proporsional & Rapi) */}
              <div className="hidden overflow-hidden rounded-xl border border-zinc-200 bg-white md:block">
                <div className="overflow-x-auto">
                  <table className="w-full table-fixed text-left text-sm">
                    <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                      <tr>
                        <th className="w-[48px] px-3 py-3 text-center">No</th>
                        <th className="w-[84px] px-3 py-3">Foto</th>
                        <th className="w-[26%] px-3 py-3">Item & Spesifikasi</th>
                        <th className="w-[16%] px-3 py-3">Location / Area</th>
                        <th className="w-[16%] px-3 py-3">Supplier & PIC</th>
                        <th className="w-[12%] px-3 py-3">Qty & Harga</th>
                        <th className="w-[16%] px-3 py-3">Sample & Order</th>
                        {isManager && (
                          <th className="w-[56px] px-3 py-3 text-right">
                            Aksi
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {paginatedSpecs.map((spec, idx) => {
                        const rowNo = (specPage - 1) * specPageSize + idx + 1;
                        const photos = specAttachments.filter(
                          (a) => a.entityId === spec.id
                        );
                        const parsedNote = splitNoteUrl(spec.note);
                        const cleanTitle = spec.itemName.replace(/\n+/g, " · ");
                        return (
                          <tr
                            key={spec.id}
                            className="align-top transition hover:bg-zinc-50/70"
                          >
                            <td className="px-3 py-3 text-center text-xs font-medium text-zinc-500">
                              {rowNo}
                            </td>
                            <td className="px-3 py-3">
                              <button
                                type="button"
                                onClick={() => setPreviewSpecId(spec.id)}
                                title={
                                  photos.length > 0
                                    ? "Klik untuk lihat / ganti foto"
                                    : isManager
                                      ? "Klik untuk upload foto"
                                      : "Belum ada foto"
                                }
                                className="group relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 transition hover:border-zinc-900"
                              >
                                {photos.length > 0 ? (
                                  <img
                                    src={`/api/files/${photos[0].id}`}
                                    alt={photos[0].caption || cleanTitle}
                                    className="h-full w-full object-cover transition group-hover:scale-105"
                                    loading="lazy"
                                  />
                                ) : (
                                  <ImageIcon className="h-5 w-5 text-zinc-300 transition group-hover:text-zinc-600" />
                                )}
                              </button>
                            </td>

                            <td className="px-3 py-3">
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-1">
                                  <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-700">
                                    {spec.category}
                                  </span>
                                  {spec.brand && (
                                    <span className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-zinc-600">
                                      {spec.brand}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs font-semibold leading-snug text-zinc-900">
                                  {cleanTitle}
                                </p>
                                {(spec.code ||
                                  spec.specification !== spec.itemName) && (
                                  <p className="whitespace-pre-line text-[11px] leading-relaxed text-zinc-600">
                                    {spec.code ?? spec.specification}
                                  </p>
                                )}
                                {(parsedNote.text || parsedNote.url) && (
                                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                    {parsedNote.text && (
                                      <span className="text-[11px] text-zinc-500">
                                        {parsedNote.text}
                                      </span>
                                    )}
                                    {parsedNote.url && (
                                      <a
                                        href={parsedNote.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100"
                                      >
                                        Link Referensi
                                        <ExternalLink className="h-3 w-3" />
                                      </a>
                                    )}
                                  </div>
                                )}
                              </div>
                            </td>

                            <td className="px-3 py-3 text-xs">
                              <p className="whitespace-pre-line leading-relaxed text-zinc-700 line-clamp-3">
                                {spec.locationArea || "-"}
                              </p>
                            </td>

                            <td className="px-3 py-3 text-xs">
                              {spec.supplier ? (
                                <div className="space-y-0.5">
                                  <p className="font-medium text-zinc-800">
                                    {spec.supplier}
                                  </p>
                                  {spec.pic && (
                                    <p className="whitespace-pre-line text-[11px] text-zinc-500">
                                      {spec.pic}
                                    </p>
                                  )}
                                </div>
                              ) : (
                                <span className="text-zinc-400">-</span>
                              )}
                            </td>

                            <td className="px-3 py-3 text-xs">
                              <p className="font-semibold text-zinc-900">
                                {spec.qty !== null
                                  ? `${formatQty(spec.qty)} ${spec.unit ?? ""}`
                                  : spec.unit ?? "-"}
                              </p>
                              {isManager && spec.price !== null && (
                                <p className="mt-1 text-[11px] text-zinc-500">
                                  Rp {spec.price.toLocaleString("id-ID")}
                                </p>
                              )}
                            </td>

                            <td className="px-3 py-3">
                              <div className="flex flex-col items-start gap-1.5">
                                {isManager ? (
                                  <select
                                    value={spec.orderStatus}
                                    onChange={(e) =>
                                      handleSpecStatusChange(
                                        spec.id,
                                        e.target.value as MaterialOrderStatus
                                      )
                                    }
                                    disabled={isPending}
                                    className={`w-full rounded-md border px-2 py-1 text-xs font-medium ${ORDER_BADGE[spec.orderStatus]}`}
                                  >
                                    {MATERIAL_ORDER_STATUSES.map((st) => (
                                      <option key={st} value={st}>
                                        {MATERIAL_ORDER_STATUS_LABELS[st]}
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <span
                                    className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-medium ${ORDER_BADGE[spec.orderStatus]}`}
                                  >
                                    {MATERIAL_ORDER_STATUS_LABELS[spec.orderStatus]}
                                  </span>
                                )}
                                {spec.sampleStatus && (
                                  <span
                                    className={`inline-flex rounded border px-2 py-0.5 text-[11px] font-medium ${getSampleBadgeClass(spec.sampleStatus)}`}
                                  >
                                    {spec.sampleStatus.replace(/\n/g, " · ")}
                                  </span>
                                )}
                              </div>
                            </td>

                            {isManager && (
                              <td className="px-3 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSpec(spec.id)}
                                  disabled={isPending}
                                  className="rounded-md border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                                  title="Hapus item"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <Pagination
                  totalItems={filteredSpecs.length}
                  page={specPage}
                  pageSize={specPageSize}
                  onPageChange={setSpecPage}
                  onPageSizeChange={setSpecPageSize}
                />
              </div>

              {/* Mobile Cards (< 768px) */}
              <div className="space-y-3 md:hidden">
                {paginatedSpecs.map((spec) => {
                  const photos = specAttachments.filter(
                    (a) => a.entityId === spec.id
                  );
                  const parsedNote = splitNoteUrl(spec.note);
                  const cleanTitle = spec.itemName.replace(/\n+/g, " · ");
                  return (
                    <div
                      key={spec.id}
                      className="space-y-2.5 rounded-xl border border-zinc-200 bg-white p-3.5"
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => setPreviewSpecId(spec.id)}
                          className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50"
                        >
                          {photos.length > 0 ? (
                            <img
                              src={`/api/files/${photos[0].id}`}
                              alt={photos[0].caption || cleanTitle}
                              className="h-full w-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <ImageIcon className="h-5 w-5 text-zinc-300" />
                          )}
                        </button>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="rounded bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-zinc-700">
                              {spec.category}
                            </span>
                            {spec.brand && (
                              <span className="rounded border border-zinc-200 px-1.5 py-0.5 text-[10px] text-zinc-600">
                                {spec.brand}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-zinc-900">
                            {cleanTitle}
                          </p>
                          <p className="text-xs font-medium text-zinc-700">
                            {spec.qty !== null
                              ? `${formatQty(spec.qty)} ${spec.unit ?? ""}`
                              : spec.unit ?? "-"}
                            {isManager && spec.price !== null
                              ? ` · Rp ${spec.price.toLocaleString("id-ID")}`
                              : ""}
                          </p>
                        </div>
                      </div>

                      {spec.locationArea && (
                        <p className="text-[11px] text-zinc-600">
                          Area: {spec.locationArea}
                        </p>
                      )}
                      {parsedNote.url && (
                        <a
                          href={parsedNote.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] font-medium text-zinc-700"
                        >
                          Link Referensi <ExternalLink className="h-3 w-3" />
                        </a>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2">
                        {isManager ? (
                          <select
                            value={spec.orderStatus}
                            onChange={(e) =>
                              handleSpecStatusChange(
                                spec.id,
                                e.target.value as MaterialOrderStatus
                              )
                            }
                            disabled={isPending}
                            className={`rounded-md border px-2.5 py-1.5 text-xs font-medium ${ORDER_BADGE[spec.orderStatus]}`}
                          >
                            {MATERIAL_ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {MATERIAL_ORDER_STATUS_LABELS[st]}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span
                            className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-medium ${ORDER_BADGE[spec.orderStatus]}`}
                          >
                            {MATERIAL_ORDER_STATUS_LABELS[spec.orderStatus]}
                          </span>
                        )}
                        {spec.sampleStatus && (
                          <span
                            className={`inline-flex rounded border px-2 py-0.5 text-[11px] font-medium ${getSampleBadgeClass(spec.sampleStatus)}`}
                          >
                            {spec.sampleStatus.replace(/\n/g, " · ")}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
                  <Pagination
                    totalItems={filteredSpecs.length}
                    page={specPage}
                    pageSize={specPageSize}
                    onPageChange={setSpecPage}
                    onPageSizeChange={setSpecPageSize}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Toolbar Template & Import Excel Propose SPV */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white p-4">
            <p className="text-xs text-zinc-600">
              Ajukan kebutuhan bahan per kategori (Partisi, Plafond, MEP) & alat
              kerja dari Master Inventaris. Qty DO terpantau otomatis.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`/api/exports/projects/${projectId}/preparing-template?type=request`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
              >
                <Download className="h-3.5 w-3.5" />
                Template Excel
              </a>
              <input
                ref={reqFileRef}
                type="file"
                accept=".xlsx"
                className="hidden"
                onChange={(e) =>
                  handleExcelUpload("request", e.target.files?.[0])
                }
              />
              <button
                type="button"
                onClick={() => reqFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-900 hover:bg-zinc-100"
              >
                <Upload className="h-3.5 w-3.5" />
                Import Excel
              </button>
              <button
                type="button"
                onClick={() => setShowAddRequestModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Ajukan Kebutuhan
              </button>
            </div>
          </div>

          {/* Modal Propose Kebutuhan (SPV / PM) */}
          <Modal
            open={showAddRequestModal}
            onClose={() => {
              setShowAddRequestModal(false);
              setFeedback(null);
            }}
            title="Ajukan Kebutuhan Bahan / Alat Kerja"
            subtitle="Pilih jenis kebutuhan (Bahan atau Alat Kerja dari Master Inventaris) lalu lengkapi jumlah dan keterangan."
            size="2xl"
          >
            <form onSubmit={handleCreateRequest} className="space-y-4">
              {feedback?.type === "error" && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {feedback.message}
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-700">
                  Jenis Pengajuan
                </span>
                <div className="flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setReqType("MATERIAL")}
                    className={`rounded-md px-3 py-1 font-medium ${
                      reqType === "MATERIAL"
                        ? "bg-zinc-900 text-white"
                        : "text-zinc-600"
                    }`}
                  >
                    Bahan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReqType("TOOL");
                      setReqCategory("Alat Kerja");
                    }}
                    className={`rounded-md px-3 py-1 font-medium ${
                      reqType === "TOOL"
                        ? "bg-zinc-900 text-white"
                        : "text-zinc-600"
                    }`}
                  >
                    Alat Kerja (Inventaris)
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-zinc-700">
                    Kategori
                  </label>
                  {requestCategoryOptions.length > 0 ? (
                    <select
                      value={reqCategory}
                      onChange={(e) => setReqCategory(e.target.value)}
                      className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                    >
                      {!requestCategoryOptions.includes(reqCategory) &&
                        reqCategory && (
                          <option value={reqCategory}>{reqCategory}</option>
                        )}
                      {requestCategoryOptions.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      value={reqCategory}
                      onChange={(e) => setReqCategory(e.target.value)}
                      placeholder="Kategori (Partisi / Plafond)"
                      className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                    />
                  )}
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-zinc-700">
                    {reqType === "TOOL" ? "Alat Kerja (Inventaris)" : "Nama Bahan"}
                  </label>
                  {reqType === "TOOL" ? (
                    <select
                      required
                      value={reqInventoryId}
                      onChange={(e) => setReqInventoryId(e.target.value)}
                      className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                    >
                      {inventoryTools.length === 0 ? (
                        <option value="">
                          Belum ada alat kerja di Master Inventaris
                        </option>
                      ) : (
                        inventoryTools.map((tool) => (
                          <option key={tool.id} value={tool.id}>
                            {tool.code} — {tool.name} (Tersedia: {tool.qty}{" "}
                            {tool.unit})
                          </option>
                        ))
                      )}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      value={reqItemName}
                      onChange={(e) => setReqItemName(e.target.value)}
                      placeholder="Nama bahan (mis. Hollow 4x4 / Kabel NYM)"
                      className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                    />
                  )}
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-zinc-700">
                    Jumlah{reqType === "MATERIAL" ? " & Satuan" : ""}
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min={0.01}
                      step="0.01"
                      required
                      value={reqQty}
                      onChange={(e) => setReqQty(e.target.value)}
                      placeholder="Qty"
                      className="w-24 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                    />
                    {reqType === "MATERIAL" && (
                      <input
                        type="text"
                        required
                        value={reqUnit}
                        onChange={(e) => setReqUnit(e.target.value)}
                        placeholder="pcs"
                        className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                      />
                    )}
                  </div>
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-700">
                    Keterangan (Opsional)
                  </label>
                  <textarea
                    rows={3}
                    value={reqNote}
                    onChange={(e) => setReqNote(e.target.value)}
                    placeholder="Keterangan penggunaan, spesifikasi ukuran, atau area pemasangan..."
                    className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddRequestModal(false)}
                  className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={
                    isPending ||
                    (reqType === "TOOL" && inventoryTools.length === 0)
                  }
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
                >
                  {isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  Ajukan Kebutuhan
                </button>
              </div>
            </form>
          </Modal>

          {/* Daftar Kebutuhan Dikelompokkan per Kategori */}
          {groupedRequests.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-10 text-center">
              <Wrench className="mx-auto mb-3 h-9 w-9 text-zinc-500" />
              <p className="text-sm font-medium text-zinc-800">
                Belum ada pengajuan kebutuhan bahan atau alat kerja
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Gunakan form di atas atau import Excel untuk mengajukan
                kebutuhan proyek.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {groupedRequests.map(([categoryName, rows]) => (
                <section
                  key={categoryName}
                  className="overflow-hidden rounded-xl border border-zinc-200 bg-white"
                >
                  <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-4 py-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-800">
                      {categoryName}
                    </h3>
                    <span className="text-xs text-zinc-500">
                      {rows.length} item
                    </span>
                  </div>
                  <div className="divide-y divide-zinc-200">
                    {rows.map((row) => (
                      <div
                        key={row.id}
                        className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-zinc-900">
                              {row.itemName}
                            </span>
                            <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[11px] font-medium text-zinc-600">
                              {MATERIAL_REQUEST_TYPE_LABELS[row.requestType]}
                            </span>
                            <span
                              className={`rounded border px-2 py-0.5 text-[11px] font-medium ${REQUEST_BADGE[row.status]}`}
                            >
                              {MATERIAL_REQUEST_STATUS_LABELS[row.status]}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-600">
                            Diajukan:{" "}
                            <span className="font-semibold text-zinc-900">
                              {formatQty(row.qty)} {row.unit}
                            </span>{" "}
                            · oleh {row.requestedByName}
                            {row.note ? ` · ${row.note}` : ""}
                          </p>
                          <p className="text-xs text-zinc-500">
                            Status di DO:{" "}
                            {row.doLatestCode && row.doLatestStatus ? (
                              <span className="font-medium text-zinc-800">
                                {formatQty(row.doQty)} {row.unit} (
                                {row.doLatestCode} ·{" "}
                                {DELIVERY_STATUS_LABELS[row.doLatestStatus]})
                              </span>
                            ) : (
                              <span>Belum masuk DO</span>
                            )}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {isManager &&
                            row.requestType === "MATERIAL" &&
                            row.status === "PROPOSED" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleRequestStatus(row.id, "APPROVED")
                                  }
                                  disabled={isPending}
                                  className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  Setujui
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleRequestStatus(row.id, "REJECTED")
                                  }
                                  disabled={isPending}
                                  className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  Tolak
                                </button>
                              </>
                            )}
                          {(isManager || row.requestedById === userId) && (
                            <button
                              type="button"
                              onClick={() => handleDeleteRequest(row.id)}
                              disabled={isPending}
                              className="rounded-md border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-100"
                              title="Hapus pengajuan"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
              <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
                <Pagination
                  totalItems={requests.length}
                  page={reqPage}
                  pageSize={reqPageSize}
                  onPageChange={setReqPage}
                  onPageSizeChange={setReqPageSize}
                />
              </div>
            </div>
          )}
        </div>
      )}
      <ImagePreviewModal
        open={Boolean(previewSpec)}
        onClose={() => setPreviewSpecId(null)}
        title={previewSpec ? previewSpec.itemName.replace(/\n+/g, " · ") : ""}
        subtitle={
          previewSpec
            ? previewSpec.brand
              ? `${previewSpec.category} · ${previewSpec.brand}`
              : previewSpec.category
            : undefined
        }
        images={previewPhotos}
        footer={
          previewSpec && isManager ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-zinc-500">
                1 foto per item material (mengunggah foto baru akan menggantikan
                foto sebelumnya).
              </p>
              <PhotoUploader
                projectId={projectId}
                entityType="MATERIAL_SPEC"
                entityId={previewSpec.id}
                allowedStages={["SAMPLE"]}
                defaultStage="SAMPLE"
                buttonLabel={
                  previewPhotos.length > 0 ? "Ganti Foto" : "Upload Foto"
                }
                compact
                onUploaded={() => router.refresh()}
              />
            </div>
          ) : undefined
        }
      />
    </div>
  );
}
