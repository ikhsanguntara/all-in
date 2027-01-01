import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { ProjectPhotosPanel } from "@/components/photos/ProjectPhotosPanel";
import { ProjectTabs } from "@/components/projects/ProjectTabs";
import { AuthError, requirePageAuth, requireProjectAccess } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ProjectPhotosPage({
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
  const [project, attachments] = await Promise.all([
    db.project.findUniqueOrThrow({
      where: { id: projectId },
      select: { id: true, name: true, mallName: true, unitCode: true },
    }),
    db.attachment.findMany({
      where: { projectId },
      include: { uploadedBy: { select: { name: true } } },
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

        <ProjectPhotosPanel
          projectId={project.id}
          userRole={session.user.role}
          photos={attachments.map((a) => ({
            id: a.id,
            entityType: a.entityType,
            stage: a.stage,
            isClientVisible: a.isClientVisible,
            caption: a.caption,
            uploadedByName: a.uploadedBy.name,
            createdAt: a.createdAt.toISOString(),
          }))}
        />
      </div>
    </AppShell>
  );
}
