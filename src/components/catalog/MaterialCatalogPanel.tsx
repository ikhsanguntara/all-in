"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Boxes,
  Loader2,
  PackagePlus,
  Pencil,
  Plus,
  Power,
  Search,
  X,
} from "lucide-react";
import { adjustCentralStockAction } from "@/app/actions/deliveries";
import {
  createMaterialAction,
  toggleMaterialStatusAction,
  updateMaterialAction,
} from "@/app/actions/materials";
import { Modal } from "@/components/shared/Modal";
import { paginateItems, Pagination } from "@/components/shared/Pagination";
import {
  STOCK_MOVEMENT_TYPES,
  STOCK_MOVEMENT_TYPE_LABELS,
  type StockMovementType,
} from "@/lib/constants";
import { formatQty } from "@/lib/formatters";

export interface MaterialRow {
  id: string;
  sku: string;
  name: string;
  unit: string;
  centralStockQty: number;
  minStock: number;
  isActive: boolean;
}

interface MaterialCatalogPanelProps {
  materials: MaterialRow[];
  unitOptions?: string[];
}

export function MaterialCatalogPanel({
  materials,
  unitOptions = [],
}: MaterialCatalogPanelProps) {
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [unit, setUnit] = useState(unitOptions[0] ?? "");
  const [minStock, setMinStock] = useState("0");

  const [editing, setEditing] = useState<MaterialRow | null>(null);
  const [editSku, setEditSku] = useState("");
  const [editName, setEditName] = useState("");
  const [editUnit, setEditUnit] = useState("");
  const [editMinStock, setEditMinStock] = useState("0");
  const [editIsActive, setEditIsActive] = useState(true);

  const [stockTarget, setStockTarget] = useState<MaterialRow | null>(null);
  const [stockType, setStockType] = useState<StockMovementType>("IN");
  const [stockQty, setStockQty] = useState("1");
  const [stockNote, setStockNote] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return materials;
    return materials.filter(
      (m) =>
        m.sku.toLowerCase().includes(q) || m.name.toLowerCase().includes(q)
    );
  }, [materials, query]);

  const paginated = useMemo(
    () => paginateItems(filtered, page, pageSize),
    [filtered, page, pageSize]
  );

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createMaterialAction({
        sku,
        name,
        unit,
        minStock,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menambah material.",
        });
        return;
      }
      setSku("");
      setName("");
      setUnit("");
      setMinStock("0");
      setShowCreateForm(false);
      setFeedback({
        type: "success",
        message: "Material baru berhasil ditambahkan ke katalog.",
      });
    });
  }

  function openEdit(m: MaterialRow) {
    setEditing(m);
    setEditSku(m.sku);
    setEditName(m.name);
    setEditUnit(m.unit);
    setEditMinStock(String(m.minStock));
    setEditIsActive(m.isActive);
    setFeedback(null);
  }

  function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setFeedback(null);

    startTransition(async () => {
      const res = await updateMaterialAction({
        id: editing.id,
        sku: editSku,
        name: editName,
        unit: editUnit,
        minStock: editMinStock,
        isActive: editIsActive,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal memperbarui material.",
        });
        return;
      }
      setEditing(null);
      setFeedback({
        type: "success",
        message: "Data material berhasil diperbarui.",
      });
    });
  }

  function handleAdjustStock(e: React.FormEvent) {
    e.preventDefault();
    if (!stockTarget) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await adjustCentralStockAction({
        materialId: stockTarget.id,
        type: stockType,
        qty: stockQty,
        referenceNote: stockNote,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal memperbarui stok pusat.",
        });
        return;
      }
      setStockTarget(null);
      setStockQty("1");
      setStockNote("");
      setFeedback({
        type: "success",
        message: "Mutasi stok gudang pusat berhasil dicatat.",
      });
    });
  }

  function handleToggle(m: MaterialRow) {
    setFeedback(null);
    startTransition(async () => {
      const res = await toggleMaterialStatusAction({
        id: m.id,
        isActive: !m.isActive,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal mengubah status material.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: `Material ${m.sku} ${!m.isActive ? "diaktifkan" : "dinonaktifkan"}.`,
      });
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Katalog Material Perusahaan
          </h1>
          <p className="text-sm text-zinc-500">
            Master SKU, nama barang, satuan, dan batas stok minimum.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowCreateForm(true);
            setFeedback(null);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-900 text-white px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-900"
        >
          <Plus className="h-4 w-4" />
          Tambah Material
        </button>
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

      <Modal
        open={showCreateForm}
        onClose={() => setShowCreateForm(false)}
        title="Tambah SKU Material Baru"
        subtitle="Daftarkan kode SKU standar, nama barang, satuan, dan batas stok minimum."
        size="2xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-700">
                SKU
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                disabled={isPending}
                placeholder="MAT-GYP-01"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm uppercase text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-700">
                Nama Material
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isPending}
                placeholder="Gypsum Board 9mm Jayaboard"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-700">
                Satuan
              </label>
              {unitOptions.length > 0 ? (
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  disabled={isPending}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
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
                  disabled={isPending}
                  placeholder="lembar"
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-700">
                Min. Stok
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                required
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                disabled={isPending}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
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
              Simpan Material
            </button>
          </div>
        </form>
      </Modal>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari SKU atau nama material..."
          className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-500 focus:border-zinc-900 focus:outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-10 text-center">
          <Boxes className="mx-auto mb-3 h-9 w-9 text-zinc-500" />
          <p className="text-sm font-medium text-zinc-800">
            {materials.length === 0
              ? "Belum ada material di katalog"
              : "Material tidak ditemukan"}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {materials.length === 0
              ? "Klik Tambah Material untuk mendaftarkan SKU pertama."
              : "Coba ubah kata kunci pencarian."}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-100 text-xs text-zinc-500">
                <tr>
                  <th className="w-12 px-4 py-3 text-center font-medium">No</th>
                  <th className="px-4 py-3 font-medium">SKU</th>
                  <th className="px-4 py-3 font-medium">Nama Material</th>
                  <th className="px-4 py-3 font-medium">Satuan</th>
                  <th className="px-4 py-3 font-medium">Stok Pusat</th>
                  <th className="px-4 py-3 font-medium">Min. Stok</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {paginated.map((m, idx) => (
                <tr key={m.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3 text-center text-xs text-zinc-500">
                    {(page - 1) * pageSize + idx + 1}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-zinc-900">
                    {m.sku}
                  </td>
                  <td className="px-4 py-3 text-zinc-900">{m.name}</td>
                  <td className="px-4 py-3 text-zinc-700">{m.unit}</td>
                  <td className="px-4 py-3 text-zinc-800">
                    {formatQty(m.centralStockQty)}
                  </td>
                  <td className="px-4 py-3 text-zinc-500">
                    {formatQty(m.minStock)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                        m.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {m.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setStockTarget(m);
                          setStockType("IN");
                          setStockQty("1");
                          setStockNote("");
                          setFeedback(null);
                        }}
                        disabled={isPending}
                        title="Mutasi Stok Pusat"
                        className="rounded-md border border-zinc-300 p-1.5 text-zinc-900 hover:bg-zinc-100/15"
                      >
                        <PackagePlus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(m)}
                        disabled={isPending}
                        title="Edit Material"
                        className="rounded-md border border-zinc-300 p-1.5 text-zinc-700 hover:bg-zinc-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggle(m)}
                        disabled={isPending}
                        title={m.isActive ? "Nonaktifkan" : "Aktifkan"}
                        className="rounded-md border border-zinc-300 p-1.5 text-zinc-700 hover:bg-zinc-100"
                      >
                        <Power className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              </tbody>
            </table>
          </div>
          <Pagination
            totalItems={filtered.length}
            page={page}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      )}

      {stockTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleAdjustStock}
            className="w-full max-w-md space-y-4 rounded-xl border border-zinc-200 bg-white p-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">
                Mutasi Stok Pusat — {stockTarget.sku}
              </h3>
              <button
                type="button"
                onClick={() => setStockTarget(null)}
                className="text-zinc-500 hover:text-zinc-950"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-500">
              {stockTarget.name} · Stok saat ini:{" "}
              <span className="font-semibold text-zinc-800">
                {formatQty(stockTarget.centralStockQty)} {stockTarget.unit}
              </span>
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-zinc-700">
                  Tipe Mutasi
                </label>
                <select
                  value={stockType}
                  onChange={(e) =>
                    setStockType(e.target.value as StockMovementType)
                  }
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
                >
                  {STOCK_MOVEMENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {STOCK_MOVEMENT_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-zinc-700">
                  Jumlah ({stockTarget.unit})
                </label>
                <input
                  type="number"
                  min={0.01}
                  step="0.01"
                  required
                  value={stockQty}
                  onChange={(e) => setStockQty(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Catatan / Referensi PO
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={stockNote}
                onChange={(e) => setStockNote(e.target.value)}
                placeholder="Mis. PO-2026-001 dari Supplier"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStockTarget(null)}
                className="rounded-lg border border-zinc-300 px-3.5 py-2 text-xs font-medium text-zinc-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 text-white px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-900 disabled:opacity-60"
              >
                {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Simpan Mutasi
              </button>
            </div>
          </form>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleUpdate}
            className="w-full max-w-md space-y-4 rounded-xl border border-zinc-200 bg-white p-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Edit Material</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-zinc-500 hover:text-zinc-950"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-zinc-700">
                  SKU
                </label>
                <input
                  type="text"
                  required
                  value={editSku}
                  onChange={(e) => setEditSku(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm uppercase text-zinc-900"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-zinc-700">
                  Nama Material
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-zinc-700">
                    Satuan
                  </label>
                  <input
                    type="text"
                    required
                    value={editUnit}
                    onChange={(e) => setEditUnit(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-zinc-700">
                    Min. Stok
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={editMinStock}
                    onChange={(e) => setEditMinStock(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-zinc-800">
                <input
                  type="checkbox"
                  checked={editIsActive}
                  onChange={(e) => setEditIsActive(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 bg-zinc-100 accent-zinc-900"
                />
                Material Aktif
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-zinc-300 px-3.5 py-2 text-xs font-medium text-zinc-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 text-white px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-900 disabled:opacity-60"
              >
                {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
