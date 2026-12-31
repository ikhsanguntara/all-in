"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Clock, Loader2, Plus } from "lucide-react";
import { createShiftLogAction } from "@/app/actions/permits";
import { Modal } from "@/components/shared/Modal";
import { SCurveChart } from "@/components/shared/SCurveChart";
import type {
  CategoryProgressSummary,
  SCurvePoint,
} from "@/lib/calculations";
import {
  WORK_SHIFTS,
  WORK_SHIFT_LABELS,
  type WorkShift,
} from "@/lib/constants";
import { formatDateId, formatDateTimeId, formatPct } from "@/lib/formatters";

export interface ShiftLogRow {
  id: string;
  shiftDate: string;
  shiftType: WorkShift;
  manpowerCount: number;
  summary: string;
  blockers: string | null;
  createdByName: string;
}

export interface ProgressLogRow {
  id: string;
  taskTitle: string;
  progressPct: number;
  note: string | null;
  updatedByName: string;
  createdAt: string;
}

interface ProjectTrackerPanelProps {
  projectId: string;
  scurve: SCurvePoint[];
  categories: CategoryProgressSummary[];
  actualProgressPct: number;
  totalWeight: number;
  shiftLogs: ShiftLogRow[];
  progressLogs: ProgressLogRow[];
}

export function ProjectTrackerPanel({
  projectId,
  scurve,
  categories,
  actualProgressPct,
  totalWeight,
  shiftLogs,
  progressLogs,
}: ProjectTrackerPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [showShiftModal, setShowShiftModal] = useState(false);
  const [shiftDate, setShiftDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [shiftType, setShiftType] = useState<WorkShift>("NIGHT");
  const [manpowerCount, setManpowerCount] = useState("6");
  const [summary, setSummary] = useState("");
  const [blockers, setBlockers] = useState("");

  function handleCreateShift(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createShiftLogAction({
        projectId,
        shiftDate,
        shiftType,
        manpowerCount,
        summary,
        blockers,
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal menyimpan rekap shift.",
        });
        return;
      }
      setSummary("");
      setBlockers("");
      setShowShiftModal(false);
      setFeedback({
        type: "success",
        message: "Rekap shift harian/malam berhasil dicatat.",
      });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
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

      {/* Kurva S */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Kurva S (Rencana vs Aktual)
            </h2>
            <p className="text-xs text-zinc-400">
              Progres aktual proyek: {formatPct(actualProgressPct)} dari total
              bobot {formatPct(totalWeight)}
            </p>
          </div>
        </div>
        <SCurveChart data={scurve} />
      </section>

      {/* Analisis Deviasi per Kategori */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-3">
        <h2 className="text-sm font-semibold text-zinc-100">
          Analisis Progres per Kategori
        </h2>
        {categories.length === 0 ? (
          <p className="text-xs text-zinc-400">
            Belum ada item pekerjaan untuk dianalisis.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-800 text-zinc-400">
                <tr>
                  <th className="py-2 pr-3 font-medium">Kategori</th>
                  <th className="px-3 py-2 font-medium">Bobot</th>
                  <th className="px-3 py-2 font-medium">Progres</th>
                  <th className="px-3 py-2 font-medium">Selesai</th>
                  <th className="pl-3 py-2 font-medium">Terlambat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {categories.map((cat) => (
                  <tr key={`${cat.categorySortIndex}-${cat.categoryName}`}>
                    <td className="py-2.5 pr-3 font-medium text-zinc-200">
                      {cat.categoryCode ? `${cat.categoryCode} · ` : ""}
                      {cat.categoryName}
                    </td>
                    <td className="px-3 py-2.5 text-zinc-300">
                      {formatPct(cat.totalWeight)}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-amber-300">
                      {formatPct(cat.progressPct)}
                    </td>
                    <td className="px-3 py-2.5 text-zinc-300">
                      {cat.doneCount}/{cat.taskCount}
                    </td>
                    <td className="pl-3 py-2.5">
                      {cat.overdueCount > 0 ? (
                        <span className="rounded bg-red-500/15 px-1.5 py-0.5 text-red-400">
                          {cat.overdueCount} item
                        </span>
                      ) : (
                        <span className="text-zinc-500">0</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Rekap Shift Harian / Malam */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-zinc-100">
              Rekap Shift Harian / Malam
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowShiftModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Catat Shift
          </button>
        </div>

        <Modal
          open={showShiftModal}
          onClose={() => setShowShiftModal(false)}
          title="Catat Rekap Shift Harian / Malam"
        >
          <form onSubmit={handleCreateShift} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="date"
                required
                value={shiftDate}
                onChange={(e) => setShiftDate(e.target.value)}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
              <select
                value={shiftType}
                onChange={(e) => setShiftType(e.target.value as WorkShift)}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              >
                {WORK_SHIFTS.map((s) => (
                  <option key={s} value={s}>
                    {WORK_SHIFT_LABELS[s]}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                required
                value={manpowerCount}
                onChange={(e) => setManpowerCount(e.target.value)}
                placeholder="Jumlah tukang hadir"
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
            <textarea
              rows={3}
              required
              minLength={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Ringkasan pekerjaan shift ini..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
            <input
              type="text"
              value={blockers}
              onChange={(e) => setBlockers(e.target.value)}
              placeholder="Kendala / blocker (opsional)"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowShiftModal(false)}
                className="rounded-lg border border-zinc-700 px-3.5 py-2 text-xs text-zinc-300"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
              >
                {isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                Simpan Rekap Shift
              </button>
            </div>
          </form>
        </Modal>

        {shiftLogs.length > 0 && (
          <div className="divide-y divide-zinc-800 rounded-lg border border-zinc-800 bg-zinc-950/60">
            {shiftLogs.map((log) => (
              <div key={log.id} className="p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-amber-300">
                    {formatDateId(log.shiftDate)} ·{" "}
                    {WORK_SHIFT_LABELS[log.shiftType]} · {log.manpowerCount}{" "}
                    tukang
                  </span>
                  <span className="text-zinc-500">{log.createdByName}</span>
                </div>
                <p className="mt-1 text-zinc-200">{log.summary}</p>
                {log.blockers && (
                  <p className="mt-0.5 text-red-400">
                    Kendala: {log.blockers}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Riwayat Progres */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-3">
        <h2 className="text-sm font-semibold text-zinc-100">
          Riwayat Update Progres Lapangan
        </h2>
        {progressLogs.length === 0 ? (
          <p className="text-xs text-zinc-400">
            Belum ada riwayat perubahan progres.
          </p>
        ) : (
          <div className="divide-y divide-zinc-800 rounded-lg border border-zinc-800 bg-zinc-950/60">
            {progressLogs.map((pl) => (
              <div
                key={pl.id}
                className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs"
              >
                <div>
                  <span className="font-medium text-zinc-100">
                    {pl.taskTitle}
                  </span>{" "}
                  <span className="font-semibold text-amber-300">
                    → {pl.progressPct}%
                  </span>
                  {pl.note && <p className="text-zinc-400">{pl.note}</p>}
                </div>
                <span className="text-zinc-500">
                  {pl.updatedByName} · {formatDateTimeId(pl.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
