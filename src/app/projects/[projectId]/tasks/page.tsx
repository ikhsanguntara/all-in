import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { ProjectTabs } from "@/components/projects/ProjectTabs";
import { ProjectTasksPanel } from "@/components/tasks/ProjectTasksPanel";
import { AuthError, requirePageRole, requireProjectAccess } from "@/lib/auth";
import { PROJECT_MENU_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ProjectTasksPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const session = await requirePageRole(PROJECT_MENU_ROLES.TASKS);
  const { projectId } = await params;
  const { view } = await searchParams;
  const initialView =
    session.user.role === "SUPERVISOR"
      ? "gantt"
      : view === "gantt" || view === "table"
        ? view
        : "table";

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
  const [project, tasks, weeks, workers, attachments] = await Promise.all([
    db.project.findUniqueOrThrow({
      where: { id: projectId },
      select: { id: true, name: true, mallName: true, unitCode: true },
    }),
    db.projectTask.findMany({
      where: { projectId },
      include: { worker: { select: { name: true } } },
      orderBy: [{ categorySortIndex: "asc" }, { orderNo: "asc" }],
    }),
    db.projectWeek.findMany({
      where: { projectId },
      orderBy: { weekNumber: "asc" },
    }),
    db.worker.findMany({
      where: { projectId, isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, specialty: true },
    }),
    db.attachment.findMany({
      where: { projectId, entityType: "TASK_PROGRESS" },
      select: {
        id: true,
        entityId: true,
        stage: true,
        caption: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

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

        <ProjectTasksPanel
          key={initialView}
          projectId={project.id}
          userRole={session.user.role}
          initialView={initialView}
          tasks={tasks.map((t) => ({
            id: t.id,
            orderNo: t.orderNo,
            categoryCode: t.categoryCode,
            categoryName: t.categoryName,
            categorySortIndex: t.categorySortIndex,
            subCategoryName: t.subCategoryName,
            origin: t.origin,
            supplyBy: t.supplyBy,
            title: t.title,
            notes: t.notes,
            volume: t.volume !== null ? Number(t.volume) : null,
            unit: t.unit,
            weight: t.weight !== null ? Number(t.weight) : null,
            startDate: t.startDate.toISOString(),
            endDate: t.endDate.toISOString(),
            status: t.status,
            kanbanOrder: t.kanbanOrder,
            progressPct: t.progressPct,
            workerName: t.worker?.name ?? null,
          }))}
          weeks={weeks.map((w) => ({
            id: w.id,
            weekNumber: w.weekNumber,
            label: w.label,
            startDate: w.startDate.toISOString(),
            endDate: w.endDate.toISOString(),
          }))}
          workers={workers}
          attachments={attachments.map((a) => ({
            id: a.id,
            entityId: a.entityId,
            stage: a.stage,
            caption: a.caption,
            createdAt: a.createdAt.toISOString(),
          }))}
        />
      </div>
    </AppShell>
  );
}
