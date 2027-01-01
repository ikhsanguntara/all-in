"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Loader2,
  Pencil,
  Plus,
  Power,
  Search,
  Wrench,
  X,
} from "lucide-react";
import {
  createInventoryItemAction,
  toggleInventoryItemStatusAction,
  updateInventoryItemAction,
} from "@/app/actions/inventory";
import { Modal } from "@/components/shared/Modal";
import { paginateItems, Pagination } from "@/components/shared/Pagination";
import {
  INVENTORY_CONDITIONS,
  INVENTORY_CONDITION_LABELS,
  type InventoryCondition,
} from "@/lib/constants";

export interface InventoryRow {
  id: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  qty: number;
  condition: InventoryCondition;
  location: string | null;
  note: string | null;
  isActive: boolean;
}

interface InventoryPanelProps {
  items: InventoryRow[];
  categoryOptions: string[];
  unitOptions: string[];
}

const CONDITION_BADGE: Record<InventoryCondition, string> = {
  GOOD: "bg-emerald-500/10 text-emerald-700 border-emerald-200",
  DAMAGED: "bg-red-500/10 text-red-700 border-red-200",
  MAINTENANCE: "bg-amber-500/10 text-amber-700 border-amber-200",
  LOST: "bg-zinc-200 text-zinc-700 border-zinc-300",
};

export function InventoryPanel({
  items,
  categoryOptions,
  unitOptions,
}: InventoryPanelProps) {
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [conditionFilter, setConditionFilter] = useState<
    "ALL" | InventoryCondition
  >("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState(categoryOptions[0] ?? "Alat Kerja");
  const [unit, setUnit] = useState(unitOptions[0] ?? "unit");
  const [qty, setQty] = useState("1");
  const [condition, setCondition] = useState<InventoryCondition>("GOOD");
  const [location, setLocation] = useState("Gudang Pusat");
  const [note, setNote] = useState("");

  const [editing, setEditing] = useState<InventoryRow | null>(null);
  const [editCode, setEditCode] = useState("");
  const [editName, setEditName] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editUnit, setEditUnit] = useState("");
  const [editQty, setEditQty] = useState("1");
  const [editCondition, setEditCondition] =
    useState<InventoryCondition>("GOOD");
  const [editLocation, setEditLocation] = useState("");
  const [editNote, setEditNote] = useState("");
  const [editIsActive, setEditIsActive] = useState(true);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (conditionFilter !== "ALL" && item.condition !== conditionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.location ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, query, conditionFilter]);

  const paginated = useMemo(
    () => paginateItems(filtered, page, pageSize),
    [filtered, page, pageSize]
  );

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createInventoryItemAction({
        code,
        name,
        category,
        unit,
        qty,
        condition,
        location,
        note,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menambah item inventaris.",
        });
        return;
      }
      setCode("");
      setName("");
      setQty("1");
      setCondition("GOOD");
      setLocation("Gudang Pusat");
      setNote("");
      setShowCreateForm(false);
      setFeedback({
        type: "success",
        message: "Item alat kerja berhasil ditambahkan ke Master Inventaris.",
      });
    });
  }

  function openEdit(item: InventoryRow) {
    setEditing(item);
    setEditCode(item.code);
    setEditName(item.name);
    setEditCategory(item.category);
    setEditUnit(item.unit);
    setEditQty(String(item.qty));
    setEditCondition(item.condition);
    setEditLocation(item.location ?? "");
    setEditNote(item.note ?? "");
    setEditIsActive(item.isActive);
    setFeedback(null);
  }

  function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await updateInventoryItemAction({
        id: editing.id,
        code: editCode,
        name: editName,
        category: editCategory,
        unit: editUnit,
        qty: editQty,
        condition: editCondition,
        location: editLocation,
        note: editNote,
        isActive: editIsActive,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal memperbarui item inventaris.",
        });
        return;
      }
      setEditing(null);
      setFeedback({
        type: "success",
        message: "Item inventaris berhasil diperbarui.",
      });
    });
  }

  function handleToggleStatus(item: InventoryRow) {
    setFeedback(null);
    startTransition(async () => {
      const res = await toggleInventoryItemStatusAction({
        id: item.id,
        isActive: !item.isActive,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal mengubah status item.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: `Item ${item.name} ${!item.isActive ? "diaktifkan" : "dinonaktifkan"}.`,
      });
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Master Inventaris Alat Kerja
          </h1>
          <p className="text-sm text-zinc-500">
            Daftar alat kerja, jumlah (qty), dan kondisi barang untuk alokasi
            pengiriman proyek.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800"
        >
          {showCreateForm ? (
            <>
              <X className="h-4 w-4" />
              Tutup Form
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Tambah Alat Kerja
            </>
          )}
        </button>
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
        open={showCreateForm}
        onClose={() => {
          setShowCreateForm(false);
          setFeedback(null);
        }}
        title="Tambah Item Inventaris Baru"
        subtitle="Daftarkan alat kerja baru ke Master Inventaris perusahaan."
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
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Kode Item
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Mis. INV-001"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700">
                Nama Alat Kerja
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Mis. Mesin Bor Cordless Makita"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Kategori
              </label>
              {categoryOptions.length > 0 ? (
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                >
                  {categoryOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
              )}
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Qty
              </label>
              <input
                type="number"
                min={0}
                step={1}
                required
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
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
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                >
                  {!unitOptions.includes(unit) && unit && (
                    <option value={unit}>{unit}</option>
                  )}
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
                  placeholder="unit / pcs / set"
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                />
              )}
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Kondisi Barang
              </label>
              <select
                value={condition}
                onChange={(e) =>
                  setCondition(e.target.value as InventoryCondition)
                }
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              >
                {INVENTORY_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {INVENTORY_CONDITION_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Lokasi / Penyimpanan
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Gudang Pusat / Proyek"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div className="space-y-1 sm:col-span-2 lg:col-span-4">
              <label className="block text-xs font-medium text-zinc-700">
                Catatan (Opsional)
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Keterangan tambahan kondisi atau kelengkapan..."
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Simpan Item
            </button>
          </div>
        </form>
      </Modal>

      {/* Search & Filter Kondisi Barang */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Cari kode, nama alat kerja, kategori, atau lokasi..."
            className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-500 focus:border-zinc-900 focus:outline-none"
          />
        </div>
        <select
          value={conditionFilter}
          onChange={(e) => {
            setConditionFilter(e.target.value as "ALL" | InventoryCondition);
            setPage(1);
          }}
          aria-label="Filter kondisi barang"
          className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
        >
          <option value="ALL">Semua Kondisi</option>
          {INVENTORY_CONDITIONS.map((c) => (
            <option key={c} value={c}>
              {INVENTORY_CONDITION_LABELS[c]}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-10 text-center">
          <Wrench className="mx-auto mb-3 h-9 w-9 text-zinc-500" />
          <p className="text-sm font-medium text-zinc-800">
            {items.length === 0
              ? "Belum ada item inventaris alat kerja"
              : "Tidak ada item yang cocok dengan filter"}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {items.length === 0
              ? "Klik Tambah Alat Kerja untuk mulai mendata inventaris."
              : "Coba ubah kata kunci atau filter kondisi barang."}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase text-zinc-500">
                <tr>
                  <th className="w-12 px-4 py-3 text-center">No</th>
                  <th className="px-4 py-3">Kode</th>
                  <th className="px-4 py-3">Nama Alat</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Kondisi</th>
                  <th className="px-4 py-3">Lokasi</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {paginated.map((item, idx) => (
                <tr
                  key={item.id}
                  className={item.isActive ? "" : "opacity-55"}
                >
                  <td className="px-4 py-3 text-center text-xs text-zinc-500">
                    {(page - 1) * pageSize + idx + 1}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-zinc-900">
                    {item.code}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-zinc-900">{item.name}</p>
                    {item.note && (
                      <p className="text-xs text-zinc-500">{item.note}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-700">
                    {item.category}
                  </td>
                  <td className="px-4 py-3 font-semibold text-zinc-900">
                    {item.qty} {item.unit}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-medium ${CONDITION_BADGE[item.condition]}`}
                    >
                      {INVENTORY_CONDITION_LABELS[item.condition]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-600">
                    {item.location || "-"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        disabled={isPending}
                        className="rounded-md border border-zinc-200 p-1.5 text-zinc-700 hover:bg-zinc-100"
                        title="Edit item"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(item)}
                        disabled={isPending}
                        className="rounded-md border border-zinc-200 p-1.5 text-zinc-700 hover:bg-zinc-100"
                        title={
                          item.isActive ? "Nonaktifkan item" : "Aktifkan item"
                        }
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

      <Modal
        open={Boolean(editing)}
        onClose={() => {
          setEditing(null);
          setFeedback(null);
        }}
        title="Edit Item Inventaris"
      >
        <form onSubmit={handleUpdate} className="space-y-3">
          {feedback?.type === "error" && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {feedback.message}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Kode Item
              </label>
              <input
                type="text"
                required
                value={editCode}
                onChange={(e) => setEditCode(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Nama Alat
              </label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Kategori
              </label>
              {categoryOptions.length > 0 ? (
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900"
                >
                  {!categoryOptions.includes(editCategory) && editCategory && (
                    <option value={editCategory}>{editCategory}</option>
                  )}
                  {categoryOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  required
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900"
                />
              )}
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Kondisi Barang
              </label>
              <select
                value={editCondition}
                onChange={(e) =>
                  setEditCondition(e.target.value as InventoryCondition)
                }
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900"
              >
                {INVENTORY_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {INVENTORY_CONDITION_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Qty
              </label>
              <input
                type="number"
                min={0}
                step={1}
                required
                value={editQty}
                onChange={(e) => setEditQty(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Satuan
              </label>
              {unitOptions.length > 0 ? (
                <select
                  value={editUnit}
                  onChange={(e) => setEditUnit(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900"
                >
                  {!unitOptions.includes(editUnit) && editUnit && (
                    <option value={editUnit}>{editUnit}</option>
                  )}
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
                  value={editUnit}
                  onChange={(e) => setEditUnit(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900"
                />
              )}
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700">
                Lokasi
              </label>
              <input
                type="text"
                value={editLocation}
                onChange={(e) => setEditLocation(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700">
                Catatan
              </label>
              <input
                type="text"
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
            >
              {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Simpan Perubahan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
