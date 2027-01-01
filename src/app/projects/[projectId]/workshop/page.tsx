import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { ProjectTabs } from "@/components/projects/ProjectTabs";
import { WorkshopPanel } from "@/components/workshop/WorkshopPanel";
import { AuthError, requirePageRole, requireProjectAccess } from "@/lib/auth";
import { PROJECT_MENU_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { getActiveParamsByGroup } from "@/lib/params";

export const dynamic = "force-dynamic";

export default async function ProjectWorkshopPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const session = await requirePageRole(PROJECT_MENU_ROLES.WORKSHOP);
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
  const [project, items, attachments, otherProjects, unitParams] =
    await Promise.all([
      db.project.findUniqueOrThrow({
        where: { id: projectId },
        select: { id: true, name: true, mallName: true, unitCode: true },
      }),
      db.workshopItem.findMany({
        where: { projectId },
        orderBy: [{ createdAt: "desc" }],
      }),
      db.attachment.findMany({
        where: { projectId, entityType: "WORKSHOP_ITEM" },
        select: { id: true, entityId: true, stage: true, caption: true },
        orderBy: { createdAt: "desc" },
      }),
      db.project.findMany({
        where: { id: { not: projectId } },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          name: true,
          _count: { select: { workshopItems: true } },
        },
      }),
      getActiveParamsByGroup("UNIT_SATUAN"),
    ]);

  return (
    <AppShell
      user={session.user}
      activeProjectId={project.id}
      projectName={project.name}
    >
      <div className="space-y-5">
        <ProjectTabs projectId={project.id} userRole={session.user.role} />

        <WorkshopPanel
          projectId={project.id}
          userRole={session.user.role}
          unitOptions={unitParams.map((p) => p.label)}
          referenceProjects={otherProjects
            .filter((p) => p._count.workshopItems > 0)
            .map((p) => ({
              id: p.id,
              name: p.name,
              itemCount: p._count.workshopItems,
            }))}
          items={items.map((i) => ({
            id: i.id,
            code: i.code,
            name: i.name,
            spec: i.spec,
            qty: Number(i.qty),
            unit: i.unit,
            targetDate: i.targetDate ? i.targetDate.toISOString() : null,
            progressPct: i.progressPct,
            status: i.status,
            pmNote: i.pmNote,
            workshopNote: i.workshopNote,
          }))}
          attachments={attachments}
        />
      </div>
    </AppShell>
  );
}
