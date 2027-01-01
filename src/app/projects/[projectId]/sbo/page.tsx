import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { SboPanel } from "@/components/materials/SboPanel";
import { ProjectTabs } from "@/components/projects/ProjectTabs";
import { AuthError, requirePageRole, requireProjectAccess } from "@/lib/auth";
import { PROJECT_MENU_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { getActiveParamsByGroup } from "@/lib/params";

export const dynamic = "force-dynamic";

export default async function ProjectSboPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const session = await requirePageRole(PROJECT_MENU_ROLES.SBO);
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
  const [project, sboItems, attachments, unitParams] = await Promise.all([
    db.project.findUniqueOrThrow({
      where: { id: projectId },
      select: {
        id: true,
        name: true,
        mallName: true,
        unitCode: true,
      },
    }),
    db.projectSboItem.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" },
    }),
    db.attachment.findMany({
      where: {
        projectId,
        entityType: "SBO_ITEM",
      },
      select: {
        id: true,
        entityId: true,
        caption: true,
      },
      orderBy: { createdAt: "asc" },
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
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {project.name}
          </h1>
          <p className="text-sm text-zinc-500">
            {project.mallName} — Unit {project.unitCode}
          </p>
        </div>

        <ProjectTabs projectId={project.id} userRole={session.user.role} />

        <SboPanel
          projectId={project.id}
          userRole={session.user.role}
          unitOptions={unitParams.map((p) => p.label)}
          items={sboItems.map((s) => ({
            id: s.id,
            itemName: s.itemName,
            qty: Number(s.qty),
            receivedQty: Number(s.receivedQty),
            unit: s.unit,
            clientDoNumber: s.clientDoNumber,
            receivedDate: s.receivedDate ? s.receivedDate.toISOString() : null,
            condition: s.condition,
            note: s.note,
          }))}
          attachments={attachments}
        />
      </div>
    </AppShell>
  );
}
