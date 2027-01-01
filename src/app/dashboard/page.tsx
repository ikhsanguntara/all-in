import Link from "next/link";
import { endOfDay, startOfDay } from "date-fns";
import { AlertTriangle, Download } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  ProjectListClient,
  type DashboardProjectItem,
} from "@/components/projects/ProjectListClient";
import { requirePageAuth } from "@/lib/auth";
import { MANAGER_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await requirePageAuth();

  let items: DashboardProjectItem[] | null = null;
  let loadError: string | null = null;
  let kpi = {
    activeProjects: 0,
    lowStockCount: 0,
    deliveriesToday: 0,
    overdueTasks: 0,
  };

  try {
    const db = getDb();
    const today = new Date();
    const projects = await db.project.findMany({
      where:
        session.user.role === "SUPERVISOR"
          ? {
              members: {
                some: { userId: session.user.id },
              },
            }
          : undefined,
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        name: true,
        mallName: true,
        unitCode: true,
        client: true,
        projectType: true,
        status: true,
        startDate: true,
        endDate: true,
        targetOpeningDate: true,
      },
    });

    items = projects.map((p) => ({
      id: p.id,
      name: p.name,
      mallName: p.mallName,
      unitCode: p.unitCode,
      client: p.client,
      projectType: p.projectType,
      status: p.status,
      startDate: p.startDate.toISOString(),
      endDate: p.endDate.toISOString(),
      targetOpeningDate: p.targetOpeningDate
        ? p.targetOpeningDate.toISOString()
        : null,
    }));

    if (session.user.role !== "SUPERVISOR") {
      const [allMaterials, deliveriesToday, overdueTasks] = await Promise.all([
        db.material.findMany({
          where: { isActive: true },
          select: { centralStockQty: true, minStock: true },
        }),
        db.delivery.count({
          where: {
            scheduledDate: {
              gte: startOfDay(today),
              lte: endOfDay(today),
            },
            status: { not: "CANCELLED" },
          },
        }),
        db.projectTask.count({
          where: {
            status: { not: "DONE" },
            endDate: { lt: startOfDay(today) },
          },
        }),
      ]);

      kpi = {
        activeProjects: projects.filter((p) => p.status === "ACTIVE").length,
        lowStockCount: allMaterials.filter(
          (m) => Number(m.centralStockQty) <= Number(m.minStock)
        ).length,
        deliveriesToday,
        overdueTasks,
      };
    }
  } catch (error) {
    console.error("[dashboard] Gagal memuat daftar proyek:", error);
    loadError = "Gagal memuat daftar proyek dari database.";
  }

  return (
    <AppShell user={session.user}>
      {loadError || !items ? (
        <div className="rounded-xl border border-red-200 bg-red-500/10 p-6 text-center">
          <AlertTriangle className="mx-auto mb-2 h-6 w-6 text-red-600" />
          <p className="text-sm font-medium text-red-300">
            {loadError ?? "Gagal memuat data."}
          </p>
          <Link
            href="/dashboard"
            className="mt-4 inline-block rounded-lg bg-zinc-900 text-white px-4 py-2 text-xs font-semibold text-white"
          >
            Coba Lagi
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {session.user.role !== "SUPERVISOR" && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-zinc-200 bg-white p-4">
                  <p className="text-xs text-zinc-500">Proyek Aktif</p>
                  <p className="mt-1 text-2xl font-bold text-zinc-900">
                    {kpi.activeProjects}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-4">
                  <p className="text-xs text-zinc-500">Stok Pusat Menipis</p>
                  <p className="mt-1 text-2xl font-bold text-zinc-900">
                    {kpi.lowStockCount}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-4">
                  <p className="text-xs text-zinc-500">Pengiriman Hari Ini</p>
                  <p className="mt-1 text-2xl font-bold text-zinc-900">
                    {kpi.deliveriesToday}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-white p-4">
                  <p className="text-xs text-zinc-500">Tugas Terlambat</p>
                  <p
                    className={`mt-1 text-2xl font-bold ${
                      kpi.overdueTasks > 0 ? "text-red-600" : "text-emerald-700"
                    }`}
                  >
                    {kpi.overdueTasks}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href="/api/exports/stock"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export Rekap Stok (.xlsx)
                </a>
                <a
                  href="/api/exports/deliveries"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export Semua Surat Jalan (.xlsx)
                </a>
              </div>
            </div>
          )}

          <ProjectListClient
            projects={items}
            canCreateProject={MANAGER_ROLES.includes(session.user.role)}
            isSupervisor={session.user.role === "SUPERVISOR"}
          />
        </div>
      )}
    </AppShell>
  );
}
