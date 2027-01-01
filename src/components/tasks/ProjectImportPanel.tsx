"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck2, Download, Loader2, Scale, Upload } from "lucide-react";
import { importTasksBatchAction } from "@/app/actions/tasks";
import { paginateItems, Pagination } from "@/components/shared/Pagination";
import { buildStandardScheduleForProject } from "@/lib/standard-schedule";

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

export function ProjectImportPanel({
  projectId,
  projectStartDate,
}: {
  projectId: string;
  projectStartDate: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [rows, setRows] = useState<ParsedImportRow[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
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
      setPage(1);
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

  function handleLoadStandardTemplate() {
    const generated = buildStandardScheduleForProject(
      new Date(projectStartDate)
    );
    setRows(generated);
    setPage(1);
    setFeedback({
      type: "success",
      message: `${generated.length} item Time Schedule Standar dimuat (mengikuti tanggal mulai proyek).`,
    });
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
          <h2 className="text-base font-semibold text-zinc-900">
            Import BOQ &amp; Time Schedule (.xlsx / .pdf)
          </h2>
          <p className="text-xs text-zinc-500">
            Muat Time Schedule Standar, unduh template Excel, atau langsung
            unggah file PDF / Excel jadwal MS Project.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLoadStandardTemplate}
            disabled={parsing || isPending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
          >
            <CalendarCheck2 className="h-3.5 w-3.5" />
            Muat Time Schedule Standar
          </button>
          <a
            href={`/api/exports/projects/${projectId}/template`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-100"
          >
            <Download className="h-3.5 w-3.5" />
            Download Template (.xlsx)
          </a>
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

      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center hover:border-zinc-900">
        <Upload className="mb-2 h-7 w-7 text-zinc-900" />
        <span className="text-sm font-medium text-zinc-800">
          {parsing
            ? "Membaca file..."
            : "Pilih file .pdf (MS Project) atau .xlsx untuk diimport"}
        </span>
        <span className="mt-1 text-xs text-zinc-500">
          Mendukung PDF Time Schedule MS Project, Template Resmi Excel, &amp;
          Export Excel MS Project
        </span>
        <input
          type="file"
          accept=".xlsx,.pdf,application/pdf"
          disabled={parsing || isPending}
          onChange={handleFileSelect}
          className="hidden"
        />
      </label>

      {rows.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-zinc-700">
              Pratinjau: {rows.length} baris · Total Bobot:{" "}
              <span className="font-semibold text-zinc-900">
                {totalWeight.toFixed(2)}%
              </span>
            </span>
            <div className="flex gap-2">
              {totalWeight > 0 && Math.abs(totalWeight - 100) > 0.01 && (
                <button
                  type="button"
                  onClick={handleNormalizeWeights}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-900 hover:bg-zinc-100/15"
                >
                  <Scale className="h-3.5 w-3.5" />
                  Normalisasi ke 100%
                </button>
              )}
              <button
                type="button"
                disabled={isPending}
                onClick={handleCommit}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 text-white px-4 py-1.5 text-xs font-semibold text-white hover:bg-zinc-900 disabled:opacity-60"
              >
                {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Import ke Proyek
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-200 bg-zinc-100 text-zinc-500">
                  <tr>
                    <th className="w-12 px-3 py-2 text-center">No</th>
                    <th className="px-3 py-2">Kategori</th>
                    <th className="px-3 py-2">Judul &amp; Predecessor</th>
                    <th className="px-3 py-2">Bobot %</th>
                    <th className="px-3 py-2">Jadwal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {paginateItems(rows, page, pageSize).map((r, idx) => (
                    <tr key={r.orderNo}>
                      <td className="px-3 py-2 text-center text-zinc-500">
                        {(page - 1) * pageSize + idx + 1}
                      </td>
                      <td className="px-3 py-2 text-zinc-700">
                        {r.categoryCode ? `${r.categoryCode} · ` : ""}
                        {r.categoryName}
                      </td>
                      <td className="px-3 py-2 text-zinc-900">
                        <p className="font-medium">{r.title}</p>
                        {r.subCategoryName && (
                          <p className="text-[11px] text-zinc-500">
                            {r.subCategoryName}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-2 text-zinc-900">
                        {r.weight !== null ? `${r.weight}%` : "-"}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-zinc-500">
                        {r.startDate} – {r.endDate}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              totalItems={rows.length}
              page={page}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          </div>
        </div>
      )}
    </div>
  );
}
