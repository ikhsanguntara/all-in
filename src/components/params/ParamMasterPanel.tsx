"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  FolderTree,
  Loader2,
  Pencil,
  Plus,
  Power,
  SlidersHorizontal,
} from "lucide-react";
import {
  createParamAction,
  createParamGroupAction,
  toggleParamGroupStatusAction,
  toggleParamStatusAction,
  updateParamAction,
  updateParamGroupAction,
} from "@/app/actions/params";
import { Modal } from "@/components/shared/Modal";
import { paginateItems, Pagination } from "@/components/shared/Pagination";

export interface ParamItemRow {
  id: string;
  groupId: string;
  code: string;
  label: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ParamGroupRow {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  params: ParamItemRow[];
}

export function ParamMasterPanel({ groups }: { groups: ParamGroupRow[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedGroupId, setSelectedGroupId] = useState<string>(
    groups[0]?.id ?? ""
  );
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Modal Group (Create / Edit)
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<ParamGroupRow | null>(null);
  const [gCode, setGCode] = useState("");
  const [gName, setGName] = useState("");
  const [gDesc, setGDesc] = useState("");
  const [gActive, setGActive] = useState(true);

  // Modal Param (Create / Edit)
  const [paramModalOpen, setParamModalOpen] = useState(false);
  const [editingParam, setEditingParam] = useState<ParamItemRow | null>(null);
  const [pCode, setPCode] = useState("");
  const [pLabel, setPLabel] = useState("");
  const [pSortOrder, setPSortOrder] = useState("0");
  const [pActive, setPActive] = useState(true);
  const [paramPage, setParamPage] = useState(1);
  const [paramPageSize, setParamPageSize] = useState(10);

  const activeGroup =
    groups.find((g) => g.id === selectedGroupId) ?? groups[0] ?? null;

  function openCreateGroup() {
    setEditingGroup(null);
    setGCode("");
    setGName("");
    setGDesc("");
    setGActive(true);
    setFeedback(null);
    setGroupModalOpen(true);
  }

  function openEditGroup(g: ParamGroupRow) {
    setEditingGroup(g);
    setGCode(g.code);
    setGName(g.name);
    setGDesc(g.description ?? "");
    setGActive(g.isActive);
    setFeedback(null);
    setGroupModalOpen(true);
  }

  function handleSaveGroup(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      if (editingGroup) {
        const res = await updateParamGroupAction({
          id: editingGroup.id,
          code: gCode,
          name: gName,
          description: gDesc,
          isActive: gActive,
        });
        if (!res.success) {
          setFeedback({
            type: "error",
            message: res.error ?? "Gagal memperbarui group.",
          });
          return;
        }
        setGroupModalOpen(false);
        setFeedback({
          type: "success",
          message: "Param group berhasil diperbarui.",
        });
      } else {
        const res = await createParamGroupAction({
          code: gCode,
          name: gName,
          description: gDesc,
        });
        if (!res.success || !res.data) {
          setFeedback({
            type: "error",
            message: res.error ?? "Gagal menambah group.",
          });
          return;
        }
        setSelectedGroupId(res.data.id);
        setGroupModalOpen(false);
        setFeedback({
          type: "success",
          message: "Param group baru berhasil ditambahkan.",
        });
      }
      router.refresh();
    });
  }

  function openCreateParam() {
    if (!activeGroup) return;
    setEditingParam(null);
    setPCode("");
    setPLabel("");
    setPSortOrder(String((activeGroup.params.length + 1) * 10));
    setPActive(true);
    setFeedback(null);
    setParamModalOpen(true);
  }

  function openEditParam(p: ParamItemRow) {
    setEditingParam(p);
    setPCode(p.code);
    setPLabel(p.label);
    setPSortOrder(String(p.sortOrder));
    setPActive(p.isActive);
    setFeedback(null);
    setParamModalOpen(true);
  }

  function handleSaveParam(e: React.FormEvent) {
    e.preventDefault();
    if (!activeGroup) return;
    setFeedback(null);
    startTransition(async () => {
      if (editingParam) {
        const res = await updateParamAction({
          id: editingParam.id,
          groupId: activeGroup.id,
          code: pCode,
          label: pLabel,
          sortOrder: pSortOrder,
          isActive: pActive,
        });
        if (!res.success) {
          setFeedback({
            type: "error",
            message: res.error ?? "Gagal memperbarui parameter.",
          });
          return;
        }
        setParamModalOpen(false);
        setFeedback({
          type: "success",
          message: "Parameter berhasil diperbarui.",
        });
      } else {
        const res = await createParamAction({
          groupId: activeGroup.id,
          code: pCode,
          label: pLabel,
          sortOrder: pSortOrder,
        });
        if (!res.success) {
          setFeedback({
            type: "error",
            message: res.error ?? "Gagal menambah parameter.",
          });
          return;
        }
        setParamModalOpen(false);
        setFeedback({
          type: "success",
          message: "Parameter baru berhasil ditambahkan.",
        });
      }
      router.refresh();
    });
  }

  function handleToggleGroup(g: ParamGroupRow) {
    startTransition(async () => {
      await toggleParamGroupStatusAction({ id: g.id, isActive: !g.isActive });
      router.refresh();
    });
  }

  function handleToggleParam(p: ParamItemRow) {
    startTransition(async () => {
      await toggleParamStatusAction({ id: p.id, isActive: !p.isActive });
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Master Parameter & Group
          </h1>
          <p className="text-sm text-zinc-500">
            Kelola opsi dropdown dinamis (Satuan Material, Kategori Proyek,
            Tipe Proyek, Keahlian Tukang, dll.) tanpa ubah kode.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateGroup}
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 text-white px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-900"
        >
          <Plus className="h-4 w-4" />
          Tambah Param Group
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

      {groups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-10 text-center">
          <FolderTree className="mx-auto mb-3 h-8 w-8 text-zinc-500" />
          <p className="text-sm font-medium text-zinc-800">
            Belum ada Param Group terdaftar
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Klik Tambah Param Group untuk membuat kategori dropdown pertama.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
          {/* Panel Kiri: Daftar Param Group */}
          <div className="space-y-2 rounded-xl border border-zinc-200 bg-white p-3">
            <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Param Group ({groups.length})
            </p>
            <div className="space-y-1.5">
              {groups.map((g) => {
                const isSelected = activeGroup?.id === g.id;
                return (
                  <div
                    key={g.id}
                    onClick={() => {
                      setSelectedGroupId(g.id);
                      setParamPage(1);
                    }}
                    className={`cursor-pointer rounded-lg border p-3 transition ${
                      isSelected
                        ? "border-amber-400 bg-amber-50/70 ring-1 ring-amber-300"
                        : "border-zinc-200 bg-zinc-50 hover:border-zinc-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] font-semibold text-zinc-900">
                          {g.code}
                        </p>
                        <p className="truncate text-sm font-medium text-zinc-900">
                          {g.name}
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          {g.params.length} item ·{" "}
                          {g.isActive ? "Aktif" : "Nonaktif"}
                        </p>
                      </div>
                      <div
                        className="flex shrink-0 gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openEditGroup(g)}
                          title="Edit Group"
                          className="rounded p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleGroup(g)}
                          title={g.isActive ? "Nonaktifkan" : "Aktifkan"}
                          className="rounded p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950"
                        >
                          <Power className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Panel Kanan: Daftar Parameter dalam Group Terpilih */}
          {activeGroup && (
            <div className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="h-4 w-4 text-zinc-900" />
                    <h2 className="text-base font-semibold text-zinc-900">
                      {activeGroup.name}
                    </h2>
                    <span className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-[11px] text-zinc-900">
                      {activeGroup.code}
                    </span>
                  </div>
                  {activeGroup.description && (
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {activeGroup.description}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={openCreateParam}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 text-white px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-900"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Parameter
                </button>
              </div>

              {activeGroup.params.length === 0 ? (
                <div className="rounded-xl border border-dashed border-zinc-200 p-8 text-center">
                  <p className="text-sm font-medium text-zinc-800">
                    Belum ada parameter di group ini
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Klik Tambah Parameter untuk menambahkan opsi dropdown.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-50">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-zinc-200 bg-zinc-100 text-xs text-zinc-500">
                      <tr>
                        <th className="px-4 py-2.5 font-medium">Urutan</th>
                        <th className="px-4 py-2.5 font-medium">Kode</th>
                        <th className="px-4 py-2.5 font-medium">
                          Label Dropdown
                        </th>
                        <th className="px-4 py-2.5 font-medium">Status</th>
                        <th className="px-4 py-2.5 text-right font-medium">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {paginateItems(activeGroup.params, paramPage, paramPageSize).map((p) => (
                        <tr key={p.id} className="hover:bg-zinc-100/50">
                          <td className="px-4 py-2.5 text-xs text-zinc-500">
                            {p.sortOrder}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-xs text-zinc-900">
                            {p.code}
                          </td>
                          <td className="px-4 py-2.5 font-medium text-zinc-900">
                            {p.label}
                          </td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                                p.isActive
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-red-50 text-red-700"
                              }`}
                            >
                              {p.isActive ? "Aktif" : "Nonaktif"}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditParam(p)}
                                title="Edit Parameter"
                                className="rounded-md border border-zinc-300 p-1.5 text-zinc-700 hover:bg-zinc-100"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleParam(p)}
                                title={
                                  p.isActive ? "Nonaktifkan" : "Aktifkan"
                                }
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
                  <Pagination
                    totalItems={activeGroup.params.length}
                    page={paramPage}
                    pageSize={paramPageSize}
                    onPageChange={setParamPage}
                    onPageSizeChange={setParamPageSize}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Modal Param Group */}
      <Modal
        open={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        title={editingGroup ? "Edit Param Group" : "Tambah Param Group Baru"}
      >
        <form onSubmit={handleSaveGroup} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-700">
              Kode Group (Huruf Besar / Underscore)
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={gCode}
              onChange={(e) => setGCode(e.target.value)}
              placeholder="Mis. UNIT_SATUAN"
              className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm uppercase text-zinc-900 placeholder:normal-case focus:border-zinc-900 focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-700">
              Nama Group
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={gName}
              onChange={(e) => setGName(e.target.value)}
              placeholder="Mis. Satuan Material"
              className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-700">
              Deskripsi (Opsional)
            </label>
            <input
              type="text"
              value={gDesc}
              onChange={(e) => setGDesc(e.target.value)}
              placeholder="Keterangan pemakaian dropdown..."
              className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
            />
          </div>
          {editingGroup && (
            <label className="flex items-center gap-2 text-sm text-zinc-800">
              <input
                type="checkbox"
                checked={gActive}
                onChange={(e) => setGActive(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 bg-zinc-100 accent-zinc-900"
              />
              Group Aktif
            </label>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setGroupModalOpen(false)}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-xs text-zinc-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 text-white px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-900"
            >
              {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Simpan Group
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Param Item */}
      <Modal
        open={paramModalOpen}
        onClose={() => setParamModalOpen(false)}
        title={
          editingParam
            ? "Edit Parameter"
            : `Tambah Parameter — ${activeGroup?.name ?? ""}`
        }
      >
        <form onSubmit={handleSaveParam} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-700">
              Kode Parameter
            </label>
            <input
              type="text"
              required
              value={pCode}
              onChange={(e) => setPCode(e.target.value)}
              placeholder="Mis. LEMBAR"
              className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm uppercase text-zinc-900 placeholder:normal-case focus:border-zinc-900 focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-700">
              Label Tampilan Dropdown
            </label>
            <input
              type="text"
              required
              value={pLabel}
              onChange={(e) => setPLabel(e.target.value)}
              placeholder="Mis. lembar"
              className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-700">
              Urutan Tampil
            </label>
            <input
              type="number"
              min={0}
              required
              value={pSortOrder}
              onChange={(e) => setPSortOrder(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900"
            />
          </div>
          {editingParam && (
            <label className="flex items-center gap-2 text-sm text-zinc-800">
              <input
                type="checkbox"
                checked={pActive}
                onChange={(e) => setPActive(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 bg-zinc-100 accent-zinc-900"
              />
              Parameter Aktif
            </label>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setParamModalOpen(false)}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-xs text-zinc-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 text-white px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-900"
            >
              {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Simpan Parameter
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
