"use client";

import { useCallback, useEffect, useState } from "react";
import {
  History,
  RefreshCw,
  Search,
  User as UserIcon,
} from "lucide-react";
import {
  AUDIT_ACTION_LABELS,
  AUDIT_ENTITY_LABELS,
} from "@/lib/audit";
import { USER_ROLE_LABELS, type UserRole } from "@/lib/constants";
import { formatDateTimeId } from "@/lib/formatters";

interface AuditLogItem {
  id: string;
  projectId: string | null;
  entityType: string;
  entityId: string;
  action: string;
  oldValue: unknown;
  newValue: unknown;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
  project: {
    id: string;
    unitCode: string;
    name: string;
  } | null;
}

interface AuditLogPanelProps {
  projectId?: string;
  title?: string;
  subtitle?: string;
}

const AUDIT_FIELD_LABELS: Record<string, string> = {
  itemName: "Nama Item",
  itemCode: "Kode Item",
  requestType: "Jenis",
  deliveryCode: "No. Surat Jalan",
  status: "Status",
  orderStatus: "Status Order",
  progressPct: "Progres (%)",
  qty: "Qty",
  unit: "Satuan",
  condition: "Kondisi",
  loadedItemCount: "Item Dimuat",
  totalItems: "Total Item",
  receivedQty: "Diterima",
  returnedQty: "Kembali Baik",
  damagedQty: "Rusak",
  lostQty: "Hilang",
  remainingAtSite: "Sisa Lapangan",
  returnNote: "Catatan Retur",
  sourceProjectId: "Proyek Sumber",
  copiedCount: "Jumlah Disalin",
  importedCount: "Jumlah Diimport",
  savedImageCount: "Gambar Disimpan",
  isActive: "Aktif",
  isClientVisible: "Tampil ke Klien",
  name: "Nama",
  email: "Email",
  role: "Role",
  title: "Judul",
  weight: "Bobot (%)",
  stage: "Tahap Foto",
  entityType: "Target",
  sizeBytes: "Ukuran (byte)",
  note: "Catatan",
};

function formatFieldValue(key: string, v: unknown): string {
  if (typeof v === "boolean") return v ? "Ya" : "Tidak";
  if (key === "requestType") {
    if (v === "TOOL") return "Alat Kerja";
    if (v === "MATERIAL") return "Bahan";
  }
  if (typeof v === "object" && v !== null) return JSON.stringify(v);
  return String(v);
}

function formatJsonSummary(val: unknown): string {
  if (val === null || val === undefined) return "—";
  if (typeof val !== "object") return String(val);
  const entries = Object.entries(val as Record<string, unknown>);
  if (entries.length === 0) return "—";
  return entries
    .map(
      ([k, v]) =>
        `${AUDIT_FIELD_LABELS[k] ?? k}: ${formatFieldValue(k, v)}`
    )
    .join(" · ");
}

export function AuditLogPanel({
  projectId,
  title = "Log Aktivitas & Audit",
  subtitle = "Riwayat perubahan data, pelaku terakhir (last update), dan jejak proses di setiap modul.",
}: AuditLogPanelProps) {
  const [items, setItems] = useState<AuditLogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [entityType, setEntityType] = useState("");
  const [action, setAction] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");

  const loadLogs = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const params = new URLSearchParams();
        if (projectId) params.set("projectId", projectId);
        if (entityType) params.set("entityType", entityType);
        if (action) params.set("action", action);
        if (query) params.set("q", query);
        params.set("page", String(page));
        params.set("limit", "25");

        const res = await fetch(`/api/audit-logs?${params.toString()}`, {
          cache: "no-store",
          signal,
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Gagal memuat log aktivitas.");
        }

        setItems(data.items ?? []);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
        setError(null);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(
          err instanceof Error
            ? err.message
            : "Terjadi gangguan saat memuat log aktivitas."
        );
      } finally {
        setLoading(false);
      }
    },
    [projectId, entityType, action, query, page]
  );

  const fetchLogs = useCallback(() => {
    setLoading(true);
    setError(null);
    void loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (projectId) params.set("projectId", projectId);
    if (entityType) params.set("entityType", entityType);
    if (action) params.set("action", action);
    if (query) params.set("q", query);
    params.set("page", String(page));
    params.set("limit", "25");

    fetch(`/api/audit-logs?${params.toString()}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Gagal memuat log aktivitas.");
        }
        setItems(data.items ?? []);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
        setError(null);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(
          err instanceof Error
            ? err.message
            : "Terjadi gangguan saat memuat log aktivitas."
        );
      })
      .finally(() => {
        setLoading(false);
      });

    return () => controller.abort();
  }, [projectId, entityType, action, query, page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setQuery(searchInput.trim());
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-semibold text-zinc-900 sm:text-xl">
            <History className="h-5 w-5 text-amber-600" />
            {title}
          </h1>
          <p className="mt-0.5 text-xs text-zinc-500 sm:text-sm">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => void fetchLogs()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Muat Ulang
        </button>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 gap-2 rounded-xl border border-zinc-200 bg-white p-3 sm:grid-cols-4">
        <form onSubmit={handleSearchSubmit} className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari nama user, email, atau ID..."
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-2 pr-3 pl-9 text-xs text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none"
          />
        </form>

        <select
          value={entityType}
          onChange={(e) => {
            setEntityType(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none"
        >
          <option value="">Semua Modul</option>
          {Object.entries(AUDIT_ENTITY_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>

        <select
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none"
        >
          <option value="">Semua Aksi</option>
          {Object.entries(AUDIT_ACTION_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {/* State 1: Loading */}
      {loading && (
        <div className="space-y-2 rounded-xl border border-zinc-200 bg-white p-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-12 animate-pulse rounded-lg bg-zinc-100"
            />
          ))}
        </div>
      )}

      {/* State 2: Error */}
      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-center">
          <p className="text-sm font-medium text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => void fetchLogs()}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Coba Lagi
          </button>
        </div>
      )}

      {/* State 3: Empty */}
      {!loading && !error && items.length === 0 && (
        <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center">
          <History className="mx-auto h-8 w-8 text-zinc-300" />
          <p className="mt-2 text-sm font-medium text-zinc-700">
            Belum ada log aktivitas yang tercatat.
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Setiap perubahan data (tambah, ubah, status, stok, upload) akan muncul di sini.
          </p>
        </div>
      )}

      {/* State 4: Data */}
      {!loading && !error && items.length > 0 && (
        <>
          {/* Mobile Cards (375px friendly) */}
          <div className="space-y-2.5 md:hidden">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-zinc-200 bg-white p-3.5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="inline-block rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                      {AUDIT_ACTION_LABELS[item.action] ?? item.action}
                    </span>
                    <span className="ml-1.5 text-xs font-medium text-zinc-700">
                      {AUDIT_ENTITY_LABELS[item.entityType] ?? item.entityType}
                    </span>
                  </div>
                  <span className="shrink-0 text-[11px] text-zinc-400">
                    {formatDateTimeId(item.createdAt)}
                  </span>
                </div>

                <div className="mt-2 flex items-center gap-1.5 text-xs text-zinc-700">
                  <UserIcon className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                  <span className="truncate font-medium">{item.user.name}</span>
                  <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-600">
                    {USER_ROLE_LABELS[item.user.role] ?? item.user.role}
                  </span>
                </div>

                {!projectId && item.project && (
                  <p className="mt-1 text-[11px] text-zinc-500">
                    Proyek: {item.project.unitCode} — {item.project.name}
                  </p>
                )}

                {(Boolean(item.oldValue) || Boolean(item.newValue)) && (
                  <div className="mt-2 space-y-1 rounded-lg bg-zinc-50 p-2 text-[11px] text-zinc-600">
                    {Boolean(item.oldValue) && (
                      <p className="break-words">
                        <span className="font-medium text-zinc-500">Sebelum:</span>{" "}
                        {formatJsonSummary(item.oldValue)}
                      </p>
                    )}
                    {Boolean(item.newValue) && (
                      <p className="break-words">
                        <span className="font-medium text-zinc-700">Sesudah:</span>{" "}
                        {formatJsonSummary(item.newValue)}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-xl border border-zinc-200 bg-white md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-600">
                  <tr>
                    <th className="px-4 py-3 font-medium">Waktu</th>
                    <th className="px-4 py-3 font-medium">Pelaku</th>
                    <th className="px-4 py-3 font-medium">Aksi</th>
                    <th className="px-4 py-3 font-medium">Modul</th>
                    {!projectId && <th className="px-4 py-3 font-medium">Proyek</th>}
                    <th className="px-4 py-3 font-medium">Detail Perubahan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {items.map((item) => (
                    <tr key={item.id} className="hover:bg-zinc-50/70">
                      <td className="whitespace-nowrap px-4 py-3 text-zinc-500">
                        {formatDateTimeId(item.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-zinc-900">
                          {item.user.name}
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          {USER_ROLE_LABELS[item.user.role] ?? item.user.role} ·{" "}
                          {item.user.email}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="inline-block rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          {AUDIT_ACTION_LABELS[item.action] ?? item.action}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-zinc-700">
                        {AUDIT_ENTITY_LABELS[item.entityType] ?? item.entityType}
                      </td>
                      {!projectId && (
                        <td className="px-4 py-3 text-zinc-600">
                          {item.project
                            ? `${item.project.unitCode} — ${item.project.name}`
                            : "Global"}
                        </td>
                      )}
                      <td className="max-w-md px-4 py-3 text-[11px] text-zinc-600">
                        {Boolean(item.oldValue) && (
                          <div className="truncate" title={formatJsonSummary(item.oldValue)}>
                            <span className="font-medium text-zinc-400">Sebelum:</span>{" "}
                            {formatJsonSummary(item.oldValue)}
                          </div>
                        )}
                        {Boolean(item.newValue) && (
                          <div className="truncate" title={formatJsonSummary(item.newValue)}>
                            <span className="font-medium text-zinc-700">Sesudah:</span>{" "}
                            {formatJsonSummary(item.newValue)}
                          </div>
                        )}
                        {!item.oldValue && !item.newValue && "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>
              Total {total} aktivitas · Halaman {page} dari {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
              >
                Berikutnya
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
