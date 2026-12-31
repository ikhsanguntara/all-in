/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Calendar, Clock, MapPin } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ProjectPermitsSection } from "@/components/projects/ProjectPermitsSection";
import { ProjectTabs } from "@/components/projects/ProjectTabs";
import { SCurveChart } from "@/components/shared/SCurveChart";
import { AuthError, requirePageAuth, requireProjectAccess } from "@/lib/auth";
import {
  buildSCurveSeries,
  calculateProjectProgressSummary,
} from "@/lib/calculations";
import {
  ATTACHMENT_STAGE_LABELS,
  PROJECT_STATUS_LABELS,
  WORK_SHIFT_LABELS,
} from "@/lib/constants";
import { getDb } from "@/lib/db";
import {
  formatDateId,
  formatOpeningCountdown,
  formatPct,
} from "@/lib/formatters";

export const dynamic = "force-dynamic";

export default async function ProjectWorkspacePage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const session = await requirePageAuth();
  const { projectId } = await params;

  try {
    await requireProjectAccess(session, projectId);
  } catch (error) {
    if (error instanceof AuthError) {
      if (error.statusCode === 404) notFound();
      redirect("/forbidden");
    }
    throw error;
  }

  const db = getDb();
  const [
    project,
    tasks,
    weeklyPlans,
    progressLogs,
    permits,
    recentPhotos,
  ] = await Promise.all([
    db.project.findUnique({
      where: { id: projectId },
      include: {
        weeks: { orderBy: { weekNumber: "asc" } },
        _count: { select: { members: true, workers: true, deliveries: true } },
      },
    }),
    db.projectTask.findMany({
      where: { projectId },
      select: {
        weight: true,
        progressPct: true,
        status: true,
        endDate: true,
        categoryCode: true,
        categoryName: true,
        categorySortIndex: true,
      },
    }),
    db.taskWeeklyPlan.findMany({
      where: { task: { projectId } },
      select: { weekId: true, plannedWeight: true },
    }),
    db.taskProgressLog.findMany({
      where: { projectId },
      select: { weekId: true, actualWeight: true },
    }),
    db.projectPermit.findMany({
      where: { projectId },
      orderBy: { updatedAt: "desc" },
    }),
    db.attachment.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { id: true, stage: true, caption: true },
    }),
  ]);

  if (!project) {
    notFound();
  }

  const countdown = formatOpeningCountdown(project.targetOpeningDate);
  const summary = calculateProjectProgressSummary(
    tasks.map((t) => ({
      weight: t.weight !== null ? Number(t.weight) : null,
      progressPct: t.progressPct,
      status: t.status,
      endDate: t.endDate,
      categoryCode: t.categoryCode,
      categoryName: t.categoryName,
      categorySortIndex: t.categorySortIndex,
    }))
  );

  const scurve = buildSCurveSeries(
    project.weeks,
    weeklyPlans.map((wp) => ({
      weekId: wp.weekId,
      plannedWeight: Number(wp.plannedWeight),
    })),
    progressLogs.map((pl) => ({
      weekId: pl.weekId,
      actualWeight: pl.actualWeight !== null ? Number(pl.actualWeight) : null,
    }))
  );

  return (
    <AppShell user={session.user} activeProjectId={project.id} projectName={project.name}>
      <div className="space-y-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight">
              {project.name}
            </h1>
            <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-200">
              {PROJECT_STATUS_LABELS[project.status]}
            </span>
            {countdown && (
              <span className="rounded-md border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300">
                Opening: {countdown}
              </span>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {project.mallName} · Unit {project.unitCode} ({project.location})
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {WORK_SHIFT_LABELS[project.workShift]}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {formatDateId(project.startDate)} – {formatDateId(project.endDate)}
            </span>
          </div>
        </div>

        <ProjectTabs projectId={project.id} userRole={session.user.role} />

        {/* KPI Proyek */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <p className="text-xs text-zinc-400">Progres Aktual</p>
            <p className="mt-1 text-2xl font-bold text-amber-400">
              {formatPct(summary.actualProgressPct)}
            </p>
            <p className="mt-0.5 text-xs text-zinc-500">
              {summary.doneCount}/{summary.taskCount} item selesai
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <p className="text-xs text-zinc-400">Tugas Terlambat</p>
            <p
              className={`mt-1 text-2xl font-bold ${
                summary.overdueCount > 0 ? "text-red-400" : "text-emerald-300"
              }`}
            >
              {summary.overdueCount}
            </p>
            <p className="mt-0.5 text-xs text-zinc-500">Item melewati deadline</p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <p className="text-xs text-zinc-400">Surat Jalan</p>
            <p className="mt-1 text-2xl font-bold text-zinc-100">
              {project._count.deliveries}
            </p>
            <p className="mt-0.5 text-xs text-zinc-500">
              {project._count.members} anggota · {project._count.workers} tukang
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <p className="text-xs text-zinc-400">Jadwal Mingguan</p>
            <p className="mt-1 text-2xl font-bold text-zinc-100">
              {project.weeks.length} Minggu
            </p>
            <p className="mt-0.5 text-xs text-zinc-500">
              Klien: {project.client}
            </p>
          </div>
        </div>

        {/* Mini Kurva S & Progress Kategori (Sembunyikan bobot/Kurva S dari SUPERVISOR) */}
        {session.user.role !== "SUPERVISOR" && (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-zinc-100">
                  Ringkasan Kurva S
                </h2>
                <Link
                  href={`/projects/${project.id}/tracker`}
                  className="text-xs font-medium text-amber-400 hover:text-amber-300"
                >
                  Lihat Tracker →
                </Link>
              </div>
              <SCurveChart data={scurve} compact />
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
              <h2 className="text-sm font-semibold text-zinc-100">
                Progres per Kategori
              </h2>
              {summary.categories.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  Belum ada item pekerjaan.
                </p>
              ) : (
                <div className="space-y-3">
                  {summary.categories.map((cat) => (
                    <div
                      key={`${cat.categorySortIndex}-${cat.categoryName}`}
                      className="space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-zinc-200">
                          {cat.categoryCode ? `${cat.categoryCode} · ` : ""}
                          {cat.categoryName}
                        </span>
                        <span className="font-semibold text-amber-300">
                          {formatPct(cat.progressPct)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                        <div
                          className="h-full bg-amber-500"
                          style={{
                            width: `${Math.min(100, cat.progressPct)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Strip Foto Terbaru */}
        <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-100">
              Dokumentasi Terbaru
            </h2>
            <Link
              href={`/projects/${project.id}/photos`}
              className="text-xs font-medium text-amber-400 hover:text-amber-300"
            >
              Semua Foto →
            </Link>
          </div>
          {recentPhotos.length === 0 ? (
            <p className="text-xs text-zinc-500">
              Belum ada foto dokumentasi pada proyek ini.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {recentPhotos.map((photo) => (
                <a
                  key={photo.id}
                  href={`/api/files/${photo.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="overflow-hidden rounded-lg border border-zinc-800"
                >
                  <img
                    src={`/api/files/${photo.id}`}
                    alt={photo.caption || ATTACHMENT_STAGE_LABELS[photo.stage]}
                    className="h-20 w-full object-cover"
                    loading="lazy"
                  />
                </a>
              ))}
            </div>
          )}
        </section>

        {/* Checklist Wajib Mall */}
        <ProjectPermitsSection
          projectId={project.id}
          permits={permits.map((p) => ({
            id: p.id,
            type: p.type,
            title: p.title,
            status: p.status,
            validUntil: p.validUntil ? p.validUntil.toISOString().slice(0, 10) : null,
            notes: p.notes,
          }))}
        />
      </div>
    </AppShell>
  );
}
