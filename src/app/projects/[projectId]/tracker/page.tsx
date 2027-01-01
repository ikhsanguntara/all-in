import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { ProjectTabs } from "@/components/projects/ProjectTabs";
import { ProjectTrackerPanel } from "@/components/tracker/ProjectTrackerPanel";
import {
  AuthError,
  requirePageRole,
  requireProjectAccess,
} from "@/lib/auth";
import { PROJECT_MENU_ROLES } from "@/lib/constants";
import {
  buildSCurveSeries,
  calculateProjectProgressSummary,
} from "@/lib/calculations";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ProjectTrackerPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const session = await requirePageRole(PROJECT_MENU_ROLES.TRACKER);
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
  const [project, weeks, tasks, weeklyPlans, progressLogs, shiftLogs] =
    await Promise.all([
      db.project.findUniqueOrThrow({
        where: { id: projectId },
        select: { id: true, name: true, mallName: true, unitCode: true },
      }),
      db.projectWeek.findMany({
        where: { projectId },
        orderBy: { weekNumber: "asc" },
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
        include: {
          task: { select: { title: true } },
          updatedBy: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
      db.dailyShiftLog.findMany({
        where: { projectId },
        include: { createdBy: { select: { name: true } } },
        orderBy: { shiftDate: "desc" },
        take: 20,
      }),
    ]);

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
    weeks,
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
          <h1 className="text-xl font-semibold tracking-tight">
            {project.name}
          </h1>
          <p className="text-sm text-zinc-500">
            {project.mallName} — Unit {project.unitCode}
          </p>
        </div>

        <ProjectTabs projectId={project.id} userRole={session.user.role} />

        <ProjectTrackerPanel
          projectId={project.id}
          scurve={scurve}
          categories={summary.categories}
          actualProgressPct={summary.actualProgressPct}
          totalWeight={summary.totalWeight}
          shiftLogs={shiftLogs.map((s) => ({
            id: s.id,
            shiftDate: s.shiftDate.toISOString(),
            shiftType: s.shiftType,
            manpowerCount: s.manpowerCount,
            summary: s.summary,
            blockers: s.blockers,
            createdByName: s.createdBy.name,
          }))}
          progressLogs={progressLogs.map((pl) => ({
            id: pl.id,
            taskTitle: pl.task.title,
            progressPct: pl.progressPct,
            note: pl.note,
            updatedByName: pl.updatedBy.name,
            createdAt: pl.createdAt.toISOString(),
          }))}
        />
      </div>
    </AppShell>
  );
}
