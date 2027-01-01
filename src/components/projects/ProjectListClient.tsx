"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FolderKanban, Plus, Search } from "lucide-react";
import { paginateItems, Pagination } from "@/components/shared/Pagination";
import {
  PROJECT_STATUSES,
  PROJECT_STATUS_LABELS,
  type ProjectStatus,
} from "@/lib/constants";
import { formatDateId, formatOpeningCountdown } from "@/lib/formatters";

export interface DashboardProjectItem {
  id: string;
  name: string;
  mallName: string;
  unitCode: string;
  client: string;
  projectType: string;
  status: ProjectStatus;
  startDate: string;
  endDate: string;
  targetOpeningDate: string | null;
}

interface ProjectListClientProps {
  projects: DashboardProjectItem[];
  canCreateProject: boolean;
  isSupervisor: boolean;
}

export function ProjectListClient({
  projects,
  canCreateProject,
  isSupervisor,
}: ProjectListClientProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | ProjectStatus>("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(9);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== "ALL" && p.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.mallName.toLowerCase().includes(q) ||
        p.unitCode.toLowerCase().includes(q) ||
        p.client.toLowerCase().includes(q) ||
        p.projectType.toLowerCase().includes(q)
      );
    });
  }, [projects, query, statusFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Daftar Proyek
          </h1>
          <p className="text-sm text-zinc-500">
            {isSupervisor
              ? "Proyek yang ditugaskan kepada Anda."
              : "Pilih proyek untuk membuka workspace operasional."}
          </p>
        </div>

        {canCreateProject && (
          <Link
            href="/projects/new"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-900 text-white px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-900"
          >
            <Plus className="h-4 w-4" />
            Buat Proyek
          </Link>
        )}
      </div>

      {/* Search & Filter */}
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
            placeholder="Cari nama proyek, mall, unit, atau brand..."
            className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-500 focus:border-zinc-900 focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as "ALL" | ProjectStatus);
            setPage(1);
          }}
          aria-label="Filter status proyek"
          className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
        >
          <option value="ALL">Semua Status</option>
          {PROJECT_STATUSES.map((st) => (
            <option key={st} value={st}>
              {PROJECT_STATUS_LABELS[st]}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-10 text-center">
          <FolderKanban className="mx-auto mb-3 h-9 w-9 text-zinc-500" />
          <p className="text-sm font-medium text-zinc-800">
            {projects.length === 0
              ? "Belum ada proyek tersedia"
              : "Tidak ada proyek yang cocok dengan pencarian"}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {isSupervisor
              ? "Anda belum ditugaskan ke proyek mana pun. Hubungi Owner."
              : canCreateProject && projects.length === 0
                ? "Klik Buat Proyek untuk memulai proyek baru."
                : "Coba ubah kata kunci atau filter status."}
          </p>
          {canCreateProject && projects.length === 0 && (
            <Link
              href="/projects/new"
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-zinc-900 text-white px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-900"
            >
              <Plus className="h-3.5 w-3.5" />
              Buat Proyek Pertama
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {paginateItems(filtered, page, pageSize).map((project) => {
              const countdown = formatOpeningCountdown(project.targetOpeningDate);
              return (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}`}
                  className="rounded-xl border border-zinc-200 bg-white p-4 transition hover:border-zinc-300 hover:bg-zinc-100"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                        {project.projectType}
                      </span>
                      <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700">
                        {PROJECT_STATUS_LABELS[project.status]}
                      </span>
                    </div>
                    <h2 className="font-semibold leading-snug text-zinc-900">
                      {project.name}
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">
                    {project.mallName} — Unit {project.unitCode}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-zinc-500">
                    <span>
                      {formatDateId(project.startDate)} –{" "}
                      {formatDateId(project.endDate)}
                    </span>
                    {countdown && (
                      <span className="rounded bg-white/15 px-1.5 py-0.5 font-semibold text-zinc-900">
                        {countdown}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
            <Pagination
              totalItems={filtered.length}
              page={page}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[9, 18, 36]}
            />
          </div>
        </div>
      )}
    </div>
  );
}
