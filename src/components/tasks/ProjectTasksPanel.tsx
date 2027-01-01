"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Download,
  FileSpreadsheet,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { createTaskAction, deleteTaskAction } from "@/app/actions/tasks";
import {
  type DrawerAttachment,
  type DrawerTaskItem,
  ItemDetailDrawer,
} from "@/components/shared/ItemDetailDrawer";
import { Modal } from "@/components/shared/Modal";
import { paginateItems, Pagination } from "@/components/shared/Pagination";
import { GanttChart } from "@/components/gantt/GanttChart";
import { calculateIsOverdue } from "@/lib/calculations";
import {
  MANAGER_ROLES,
  SUPPLY_BY_LABELS,
  SUPPLY_BY_OPTIONS,
  TASK_ORIGINS,
  TASK_ORIGIN_LABELS,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  type SupplyBy,
  type TaskOrigin,
  type TaskStatus,
  type UserRole,
} from "@/lib/constants";
import { formatDateId } from "@/lib/formatters";

export interface ProjectTaskRow extends DrawerTaskItem {
  categorySortIndex: number;
  origin: TaskOrigin;
  supplyBy: SupplyBy;
  volume: number | null;
  unit: string | null;
  kanbanOrder: number;
}

export interface ProjectWeekInfo {
  id: string;
  weekNumber: number;
  label: string;
  startDate: string;
  endDate: string;
}

export interface ProjectWorkerOption {
  id: string;
  name: string;
  specialty: string;
}

interface ProjectTasksPanelProps {
  projectId: string;
  userRole: UserRole;
  initialView?: "table" | "gantt";
  tasks: ProjectTaskRow[];
  weeks: ProjectWeekInfo[];
  workers: ProjectWorkerOption[];
  attachments: DrawerAttachment[];
}

export function ProjectTasksPanel({
  projectId,
  userRole,
  initialView = "table",
  tasks: initialTasks,
  weeks,
  workers,
  attachments,
}: ProjectTasksPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tasks, setTasks] = useState<ProjectTaskRow[]>(initialTasks);
  const [prevInitialTasks, setPrevInitialTasks] =
    useState<ProjectTaskRow[]>(initialTasks);
  const [selectedTask, setSelectedTask] = useState<ProjectTaskRow | null>(null);

  if (prevInitialTasks !== initialTasks) {
    setPrevInitialTasks(initialTasks);
    setTasks(initialTasks);
    if (selectedTask) {
      setSelectedTask(
        initialTasks.find((t) => t.id === selectedTask.id) ?? null
      );
    }
  }
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | TaskStatus | "OVERDUE">("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [categoryCode, setCategoryCode] = useState("A");
  const [categoryName, setCategoryName] = useState("Pekerjaan Persiapan");
  const [categorySortIndex, setCategorySortIndex] = useState("1");
  const [subCategoryName, setSubCategoryName] = useState("");
  const [origin, setOrigin] = useState<TaskOrigin>("BASE");
  const [supplyBy, setSupplyBy] = useState<SupplyBy>("CONTRACTOR");
  const [workerId, setWorkerId] = useState("");
  const [weight, setWeight] = useState("");
  const [startDate, setStartDate] = useState(
    weeks[0]?.startDate.slice(0, 10) ?? new Date().toISOString().slice(0, 10)
  );
  const [endDate, setEndDate] = useState(
    weeks[0]?.endDate.slice(0, 10) ?? new Date().toISOString().slice(0, 10)
  );

  const totalWeight = useMemo(
    () => tasks.reduce((sum, t) => sum + (t.weight ?? 0), 0),
    [tasks]
  );

  const categoryOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of tasks) {
      const key = `${t.categoryCode ?? "-"} · ${t.categoryName}`;
      if (!map.has(key)) map.set(key, key);
    }
    return Array.from(map.values());
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (categoryFilter !== "ALL") {
        const catKey = `${t.categoryCode ?? "-"} · ${t.categoryName}`;
        if (catKey !== categoryFilter) return false;
      }
      if (statusFilter === "OVERDUE") {
        if (
          !calculateIsOverdue({
            endDate: new Date(t.endDate),
            status: t.status,
          })
        ) {
          return false;
        }
      } else if (statusFilter !== "ALL") {
        if (t.status !== statusFilter) return false;
      }
      if (q) {
        const haystack = [
          t.title,
          t.categoryCode ?? "",
          t.categoryName,
          t.subCategoryName ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, searchQuery, categoryFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const paginatedTasks = useMemo(
    () => paginateItems(filteredTasks, safePage, pageSize),
    [filteredTasks, safePage, pageSize]
  );

  const hasActiveFilter =
    searchQuery.trim() !== "" ||
    categoryFilter !== "ALL" ||
    statusFilter !== "ALL";

  function resetFilters() {
    setSearchQuery("");
    setCategoryFilter("ALL");
    setStatusFilter("ALL");
    setPage(1);
  }

  const isOwner = MANAGER_ROLES.includes(userRole);

  function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createTaskAction({
        projectId,
        workerId: workerId || null,
        orderNo: tasks.length + 1,
        categoryCode,
        categoryName,
        categorySortIndex,
        subCategoryName: subCategoryName || null,
        origin,
        supplyBy,
        title,
        weight: weight || null,
        startDate,
        endDate,
        status: "BACKLOG",
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menambah tugas.",
        });
        return;
      }
      setTitle("");
      setWeight("");
      setShowCreate(false);
      setFeedback({ type: "success", message: "Tugas baru ditambahkan." });
      router.refresh();
    });
  }

  function handleDeleteTask(taskId: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteTaskAction({ projectId, taskId });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menghapus tugas.",
        });
        return;
      }
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      setFeedback({ type: "success", message: "Tugas dihapus." });
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700">
            Total Item: <strong className="text-zinc-900">{tasks.length}</strong>
          </span>
          <span
            className={`rounded-md px-2.5 py-1 text-xs font-medium ${
              Math.abs(totalWeight - 100) < 0.01 || totalWeight === 0
                ? "bg-zinc-100 text-zinc-700"
                : "bg-zinc-200 text-zinc-900"
            }`}
          >
            Total Bobot: {totalWeight.toFixed(1)}%
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/exports/projects/${projectId}/schedule`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100"
          >
            <Download className="h-3.5 w-3.5" />
            Export Jadwal
          </a>
          {isOwner && (
            <>
              <Link
                href={`/projects/${projectId}/import`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Import BOQ
              </Link>
              <button
                type="button"
                onClick={() => setShowCreate((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Tugas
              </button>
            </>
          )}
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

      <Modal
        open={showCreate && isOwner}
        onClose={() => setShowCreate(false)}
        title="Tambah Item Pekerjaan"
        subtitle="Tambahkan item pekerjaan baru ke daftar BOQ & jadwal proyek."
        size="2xl"
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="min-w-0 space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Kode Kategori
              </label>
              <input
                type="text"
                value={categoryCode}
                onChange={(e) => setCategoryCode(e.target.value)}
                placeholder="A, B, VIII"
                className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div className="min-w-0 space-y-1 sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700">
                Nama Kategori
              </label>
              <input
                type="text"
                required
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                placeholder="Pekerjaan Persiapan / Sipil"
                className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div className="min-w-0 space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Urutan
              </label>
              <input
                type="number"
                min={0}
                value={categorySortIndex}
                onChange={(e) => setCategorySortIndex(e.target.value)}
                placeholder="0"
                className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div className="min-w-0 space-y-1 sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-700">
                Judul Item Pekerjaan
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Judul item pekerjaan..."
                className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div className="min-w-0 space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Subkategori / Zona
              </label>
              <input
                type="text"
                value={subCategoryName}
                onChange={(e) => setSubCategoryName(e.target.value)}
                placeholder="Opsional"
                className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div className="min-w-0 space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Bobot (%)
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                max={100}
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="Opsional"
                className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div className="min-w-0 space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Tanggal Mulai
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div className="min-w-0 space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Tanggal Selesai
              </label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div className="min-w-0 space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Asal Item
              </label>
              <select
                value={origin}
                onChange={(e) => setOrigin(e.target.value as TaskOrigin)}
                className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              >
                {TASK_ORIGINS.map((o) => (
                  <option key={o} value={o}>
                    {TASK_ORIGIN_LABELS[o]}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-0 space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Sumber Pengadaan
              </label>
              <select
                value={supplyBy}
                onChange={(e) => setSupplyBy(e.target.value as SupplyBy)}
                className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              >
                {SUPPLY_BY_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {SUPPLY_BY_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            {workers.length > 0 && (
              <div className="min-w-0 space-y-1 sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-700">
                  Tukang Penanggung Jawab (Opsional)
                </label>
                <select
                  value={workerId}
                  onChange={(e) => setWorkerId(e.target.value)}
                  className="w-full min-w-0 rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                >
                  <option value="">-- Pilih Tukang (Opsional) --</option>
                  {workers.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.specialty})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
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
              Simpan Tugas
            </button>
          </div>
        </form>
      </Modal>

      {tasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-10 text-center">
          <p className="text-sm font-medium text-zinc-800">
            Belum ada item pekerjaan pada proyek ini
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Tambahkan tugas manual atau import dari file Excel BOQ.
          </p>
        </div>
      ) : initialView === "table" ? (
        <div className="space-y-3">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari item pekerjaan, kategori, atau zona..."
                className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter kategori pekerjaan"
                className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-800 focus:border-zinc-900 focus:outline-none"
              >
                <option value="ALL">Semua Kategori ({tasks.length})</option>
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(
                    e.target.value as "ALL" | TaskStatus | "OVERDUE"
                  );
                  setPage(1);
                }}
                aria-label="Filter status pekerjaan"
                className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-800 focus:border-zinc-900 focus:outline-none"
              >
                <option value="ALL">Semua Status</option>
                {TASK_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {TASK_STATUS_LABELS[st]}
                  </option>
                ))}
                <option value="OVERDUE">Terlambat</option>
              </select>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                >
                  <X className="h-3.5 w-3.5" />
                  Reset
                </button>
              )}
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center">
              <p className="text-sm font-medium text-zinc-800">
                Tidak ada item pekerjaan yang cocok dengan filter
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-zinc-200 bg-zinc-100 text-xs text-zinc-500">
                    <tr>
                      <th className="w-12 px-4 py-3 text-center font-medium">
                        No
                      </th>
                      <th className="px-4 py-3 font-medium">Kategori / Item</th>
                      <th className="px-4 py-3 font-medium">Jadwal</th>
                      <th className="px-4 py-3 font-medium">Bobot</th>
                      <th className="px-4 py-3 font-medium">Progres</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      {isOwner && <th className="px-4 py-3 text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {paginatedTasks.map((task, idx) => {
                      const rowNo = (safePage - 1) * pageSize + idx + 1;
                      const overdue = calculateIsOverdue({
                        endDate: new Date(task.endDate),
                        status: task.status,
                      });
                      return (
                        <tr
                          key={task.id}
                          onClick={() => setSelectedTask(task)}
                          className="cursor-pointer hover:bg-zinc-100/70"
                        >
                          <td className="px-4 py-3 text-center text-xs text-zinc-500">
                            {rowNo}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-zinc-900">
                                {task.categoryCode ?? "-"} · {task.categoryName}
                              </span>
                              {task.origin === "VO" && (
                                <span className="rounded bg-zinc-200 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-900">
                                  VO
                                </span>
                              )}
                            </div>
                            <p className="font-medium text-zinc-900">
                              {task.title}
                            </p>
                            {task.subCategoryName && (
                              <p className="text-xs text-zinc-500">
                                Zona: {task.subCategoryName}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs text-zinc-700">
                            {formatDateId(task.startDate)} –{" "}
                            {formatDateId(task.endDate)}
                            {overdue && (
                              <span className="ml-2 inline-flex items-center gap-1 rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">
                                <AlertCircle className="h-3 w-3" />
                                Terlambat
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs text-zinc-700">
                            {task.weight !== null ? `${task.weight}%` : "-"}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="h-2 w-20 overflow-hidden rounded-full bg-zinc-100">
                                <div
                                  className="h-full bg-zinc-900"
                                  style={{ width: `${task.progressPct}%` }}
                                />
                              </div>
                              <span className="text-xs font-medium text-zinc-800">
                                {task.progressPct}%
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs text-zinc-800">
                              {TASK_STATUS_LABELS[task.status]}
                            </span>
                          </td>
                          {isOwner && (
                            <td
                              className="px-4 py-3 text-right"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => handleDeleteTask(task.id)}
                                disabled={isPending}
                                className="rounded-md border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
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
                totalItems={filteredTasks.length}
                page={safePage}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
              />
            </div>
          )}
        </div>
      ) : (
        <GanttChart
          tasks={tasks}
          weeks={weeks}
          onSelectTask={(t) => setSelectedTask(t)}
        />
      )}

      <ItemDetailDrawer
        key={selectedTask?.id ?? "closed"}
        projectId={projectId}
        userRole={userRole}
        task={selectedTask}
        attachments={attachments}
        onClose={() => setSelectedTask(null)}
      />
    </div>
  );
}
