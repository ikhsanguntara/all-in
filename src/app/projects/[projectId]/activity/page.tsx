import { notFound, redirect } from "next/navigation";
import { AuditLogPanel } from "@/components/audit/AuditLogPanel";
import { AppShell } from "@/components/layout/AppShell";
import { ProjectTabs } from "@/components/projects/ProjectTabs";
import { AuthError, requirePageRole, requireProjectAccess } from "@/lib/auth";
import { PROJECT_MENU_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ProjectActivityPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const session = await requirePageRole(PROJECT_MENU_ROLES.ACTIVITY);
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
  const project = await db.project.findUniqueOrThrow({
    where: { id: projectId },
    select: { id: true, name: true, mallName: true, unitCode: true },
  });

  return (
    <AppShell
      user={session.user}
      activeProjectId={project.id}
      projectName={project.name}
    >
      <div className="space-y-5">
        <div>
          <p className="text-xs text-zinc-500">
            {project.mallName} · {project.unitCode}
          </p>
        </div>

        <ProjectTabs projectId={project.id} userRole={session.user.role} />

        <AuditLogPanel
          projectId={project.id}
          title={`Log Aktivitas — ${project.name}`}
          subtitle="Riwayat siapa yang terakhir mengupdate progres, material, surat jalan, workshop, dan perizinan di proyek ini."
        />
      </div>
    </AppShell>
  );
}
