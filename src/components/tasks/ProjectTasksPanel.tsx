"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  AlertCircle,
  CalendarRange,
  Columns3,
  Download,
  FileSpreadsheet,
  Loader2,
  Plus,
  Table2,
  Trash2,
} from "lucide-react";
import {
  createTaskAction,
  deleteTaskAction,
  moveKanbanTaskAction,
} from "@/app/actions/tasks";
import {
  type DrawerAttachment,
  type DrawerTaskItem,
  ItemDetailDrawer,
} from "@/components/shared/ItemDetailDrawer";
import { Modal } from "@/components/shared/Modal";
import { GanttChart } from "@/components/gantt/GanttChart";
import { calculateIsOverdue } from "@/lib/calculations";
import {
  KANBAN_COLUMNS,
  MANAGER_ROLES,
  SUPPLY_BY_LABELS,
  SUPPLY_BY_OPTIONS,
  TASK_ORIGINS,
  TASK_ORIGIN_LABELS,
  TASK_STATUS_LABELS,
  type SupplyBy,
  type TaskOrigin,
  type TaskStatus,
  type UserRole,
} from "@/lib/constants";
import { formatDateId, formatShortDateId } from "@/lib/formatters";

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
  initialView?: "table" | "gantt" | "kanban";
  tasks: ProjectTaskRow[];
  weeks: ProjectWeekInfo[];
  workers: ProjectWorkerOption[];
  attachments: DrawerAttachment[];
}

function KanbanCard({
  task,
  isOverdue,
  onSelect,
}: {
  task: ProjectTaskRow;
  isOverdue: boolean;
  onSelect: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: task.id });
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={onSelect}
      className={`cursor-grab rounded-lg border border-zinc-200 bg-zinc-100 p-3 text-left transition hover:border-zinc-300 ${
        isDragging ? "opacity-60 ring-2 ring-amber-500" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-medium text-zinc-900">
          {task.categoryCode ?? task.categoryName}
        </span>
        <div className="flex items-center gap-1">
          {task.status === "HOLD" && (
            <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-900">
              HOLD
            </span>
          )}
          {isOverdue && (
            <span className="rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">
              Terlambat
            </span>
          )}
        </div>
      </div>
      <p className="mt-1 text-xs font-semibold text-zinc-900">{task.title}</p>
      <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-500">
        <span>{task.progressPct}%</span>
        <span>{formatShortDateId(task.endDate)}</span>
      </div>
    </div>
  );
}

function KanbanColumn({
  status,
  label,
  tasks,
  onSelectTask,
}: {
  status: string;
  label: string;
  tasks: ProjectTaskRow[];
  onSelectTask: (task: ProjectTaskRow) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={`flex min-w-[240px] flex-1 flex-col rounded-xl border p-3 transition ${
        isOver
          ? "border-zinc-900 bg-zinc-100/80"
          : "border-zinc-200 bg-white"
      }`}
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold text-zinc-800">{label}</span>
        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-700">
          {tasks.length}
        </span>
      </div>
      <div className="space-y-2.5">
        {tasks.map((task) => (
          <KanbanCard
            key={task.id}
            task={task}
            isOverdue={calculateIsOverdue({
              endDate: new Date(task.endDate),
              status: task.status,
            })}
            onSelect={() => onSelectTask(task)}
          />
        ))}
      </div>
    </div>
  );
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
  const [view, setView] = useState<"table" | "gantt" | "kanban">(initialView);
  const [tasks, setTasks] = useState<ProjectTaskRow[]>(initialTasks);
  const [selectedTask, setSelectedTask] = useState<ProjectTaskRow | null>(null);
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

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const totalWeight = useMemo(
    () => tasks.reduce((sum, t) => sum + (t.weight ?? 0), 0),
    [tasks]
  );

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

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;

    const taskId = String(active.id);
    const targetStatus = String(over.id) as TaskStatus;
    const current = tasks.find((t) => t.id === taskId);
    if (!current || current.status === targetStatus) return;

    const prevTasks = tasks;
    setFeedback(null);
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: targetStatus } : t))
    );

    startTransition(async () => {
      const res = await moveKanbanTaskAction({
        projectId,
        taskId,
        targetStatus,
      });
      if (!res.success) {
        setTasks(prevTasks);
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal memindahkan kartu Kanban.",
        });
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setView("table")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
              view === "table"
                ? "bg-zinc-900 text-white"
                : "text-zinc-700 hover:bg-zinc-100"
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            Tabel BOQ
          </button>
          <button
            type="button"
            onClick={() => setView("gantt")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
              view === "gantt"
                ? "bg-zinc-900 text-white"
                : "text-zinc-700 hover:bg-zinc-100"
            }`}
          >
            <CalendarRange className="h-3.5 w-3.5" />
            Gantt
          </button>
          <button
            type="button"
            onClick={() => setView("kanban")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
              view === "kanban"
                ? "bg-zinc-900 text-white"
                : "text-zinc-700 hover:bg-zinc-100"
            }`}
          >
            <Columns3 className="h-3.5 w-3.5" />
            Kanban
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-md px-2.5 py-1 text-xs font-medium ${
              Math.abs(totalWeight - 100) < 0.01 || totalWeight === 0
                ? "bg-zinc-100 text-zinc-700"
                : "bg-zinc-200 text-zinc-900"
            }`}
          >
            Total Bobot: {totalWeight.toFixed(1)}%
          </span>
          <a
            href={`/api/exports/projects/${projectId}/schedule`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100"
          >
            <Download className="h-3.5 w-3.5" />
            Export Jadwal
          </a>
          {isOwner && (
            <>
              <Link
                href={`/projects/${projectId}/import`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Import BOQ
              </Link>
              <button
                type="button"
                onClick={() => setShowCreate((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 text-white px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-zinc-900"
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
      ) : view === "table" ? (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-100 text-xs text-zinc-500">
              <tr>
                <th className="w-12 px-4 py-3 text-center font-medium">No</th>
                <th className="px-4 py-3 font-medium">Kategori / Item</th>
                <th className="px-4 py-3 font-medium">Jadwal</th>
                <th className="px-4 py-3 font-medium">Bobot</th>
                <th className="px-4 py-3 font-medium">Progres</th>
                <th className="px-4 py-3 font-medium">Status</th>
                {isOwner && <th className="px-4 py-3 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {tasks.map((task, idx) => {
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
                      {idx + 1}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-zinc-900">
                          {task.categoryCode ?? "-"} · {task.categoryName}
                        </span>
                        {task.origin === "VO" && (
                          <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-900">
                            VO
                          </span>
                        )}
                      </div>
                      <p className="font-medium text-zinc-900">{task.title}</p>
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
                            className="h-full bg-white"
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
      ) : view === "gantt" ? (
        <GanttChart
          tasks={tasks}
          weeks={weeks}
          onSelectTask={(t) => setSelectedTask(t)}
        />
      ) : (
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {KANBAN_COLUMNS.map((col) => {
              const colTasks = tasks.filter((t) =>
                col.status === "IN_PROGRESS"
                  ? t.status === "IN_PROGRESS" || t.status === "HOLD"
                  : t.status === col.status
              );
              return (
                <KanbanColumn
                  key={col.status}
                  status={col.status}
                  label={col.label}
                  tasks={colTasks}
                  onSelectTask={(t) => setSelectedTask(t)}
                />
              );
            })}
          </div>
        </DndContext>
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
