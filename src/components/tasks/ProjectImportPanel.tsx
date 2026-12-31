"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2, Scale, Upload } from "lucide-react";
import { importTasksBatchAction } from "@/app/actions/tasks";

interface ParsedImportRow {
  orderNo: number;
  categoryCode: string | null;
  categoryName: string;
  categorySortIndex: number;
  subCategoryName: string | null;
  title: string;
  weight: number | null;
  startDate: string;
  endDate: string;
}

export function ProjectImportPanel({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [rows, setRows] = useState<ParsedImportRow[]>([]);
  const [parsing, setParsing] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const totalWeight = useMemo(
    () => rows.reduce((sum, r) => sum + (r.weight ?? 0), 0),
    [rows]
  );

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    setParsing(true);

    try {
      const fd = new FormData();
      fd.append("projectId", projectId);
      fd.append("file", file);

      const res = await fetch("/api/imports/boq", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Gagal membaca file Excel.");
      }
      setRows(json.rows ?? []);
      setFeedback({
        type: "success",
        message: `Berhasil membaca ${json.rows?.length ?? 0} baris pekerjaan.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Gagal memproses file Excel.",
      });
    } finally {
      setParsing(false);
    }
  }

  function handleNormalizeWeights() {
    if (totalWeight <= 0) return;
    setRows((prev) =>
      prev.map((r) => ({
        ...r,
        weight:
          r.weight !== null
            ? Number(((r.weight / totalWeight) * 100).toFixed(2))
            : null,
      }))
    );
  }

  function handleCommit() {
    if (rows.length === 0) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await importTasksBatchAction({
        projectId,
        tasks: rows.map((r) => ({
          ...r,
          origin: "BASE",
          supplyBy: "CONTRACTOR",
          status: "BACKLOG",
        })),
      });
      if (!res.success) {
        setFeedback({
          type: "error",
          message: res.error ?? "Gagal mengimport BOQ.",
        });
        return;
      }
      router.push(`/projects/${projectId}/tasks`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">
            Import BOQ & Jadwal Excel (.xlsx)
          </h2>
          <p className="text-xs text-zinc-400">
            Unduh template resmi, isi item pekerjaan & bobot, lalu unggah untuk
            pratinjau sebelum disimpan.
          </p>
        </div>
        <a
          href={`/api/exports/projects/${projectId}/template`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
        >
          <Download className="h-3.5 w-3.5" />
          Download Template (.xlsx)
        </a>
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

      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-zinc-700 bg-zinc-900/40 p-8 text-center hover:border-amber-500/50">
        <Upload className="mb-2 h-7 w-7 text-amber-400" />
        <span className="text-sm font-medium text-zinc-200">
          {parsing ? "Membaca file Excel..." : "Pilih file .xlsx untuk diimport"}
        </span>
        <span className="mt-1 text-xs text-zinc-500">
          Kolom: Kode Kategori | Nama Kategori | Subkategori | Judul | Bobot % |
          Tgl Mulai | Tgl Selesai
        </span>
        <input
          type="file"
          accept=".xlsx"
          disabled={parsing || isPending}
          onChange={handleFileSelect}
          className="hidden"
        />
      </label>

      {rows.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-zinc-300">
              Pratinjau: {rows.length} baris · Total Bobot:{" "}
              <span className="font-semibold text-amber-300">
                {totalWeight.toFixed(2)}%
              </span>
            </span>
            <div className="flex gap-2">
              {totalWeight > 0 && Math.abs(totalWeight - 100) > 0.01 && (
                <button
                  type="button"
                  onClick={handleNormalizeWeights}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 px-3 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-500/15"
                >
                  <Scale className="h-3.5 w-3.5" />
                  Normalisasi ke 100%
                </button>
              )}
              <button
                type="button"
                disabled={isPending}
                onClick={handleCommit}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-60"
              >
                {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Import ke Proyek
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900/40">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-800 bg-zinc-900/80 text-zinc-400">
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">Kategori</th>
                  <th className="px-3 py-2">Judul</th>
                  <th className="px-3 py-2">Bobot %</th>
                  <th className="px-3 py-2">Jadwal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {rows.map((r) => (
                  <tr key={r.orderNo}>
                    <td className="px-3 py-2 text-zinc-400">{r.orderNo}</td>
                    <td className="px-3 py-2 text-zinc-300">
                      {r.categoryCode ? `${r.categoryCode} · ` : ""}
                      {r.categoryName}
                    </td>
                    <td className="px-3 py-2 text-zinc-100">{r.title}</td>
                    <td className="px-3 py-2 text-amber-300">
                      {r.weight !== null ? `${r.weight}%` : "-"}
                    </td>
                    <td className="px-3 py-2 text-zinc-400">
                      {r.startDate} – {r.endDate}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
