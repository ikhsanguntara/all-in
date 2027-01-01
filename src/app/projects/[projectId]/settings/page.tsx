import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import {
  ProjectForm,
  type ProjectFormInitialData,
} from "@/components/projects/ProjectForm";
import { ProjectSettingsPanel } from "@/components/projects/ProjectSettingsPanel";
import { ProjectTabs } from "@/components/projects/ProjectTabs";
import {
  AuthError,
  requirePageRole,
  requireProjectAccess,
} from "@/lib/auth";
import { MANAGER_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { getActiveParamsByGroup } from "@/lib/params";

export const dynamic = "force-dynamic";

function toDateInput(d: Date | null): string {
  if (!d) return "";
  return d.toISOString().slice(0, 10);
}

export default async function ProjectSettingsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const session = await requirePageRole(MANAGER_ROLES);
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
    members,
    assignableUsers,
    workers,
    categoryParams,
    typeParams,
    specialtyParams,
    existingItemParams,
  ] = await Promise.all([
    db.project.findUnique({
      where: { id: projectId },
      include: {
        existingItems: { orderBy: { sortOrder: "asc" } },
      },
    }),
    db.projectMember.findMany({
      where: { projectId },
      include: {
        user: { select: { name: true, email: true, role: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    db.user.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true, role: true },
    }),
    db.worker.findMany({
      where: { projectId },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        phone: true,
        specialty: true,
        isActive: true,
      },
    }),
    getActiveParamsByGroup("KATEGORI_PROYEK"),
    getActiveParamsByGroup("TIPE_PROYEK"),
    getActiveParamsByGroup("KEAHLIAN_TUKANG"),
    getActiveParamsByGroup("DATA_EKSISTING_MEP"),
  ]);

  if (!project) {
    notFound();
  }

  const initialData: ProjectFormInitialData = {
    id: project.id,
    name: project.name,
    mallName: project.mallName,
    unitCode: project.unitCode,
    location: project.location,
    client: project.client,
    contractor: project.contractor,
    category: project.category,
    projectType: project.projectType,
    workShift: project.workShift,
    startDate: toDateInput(project.startDate),
    endDate: toDateInput(project.endDate),
    targetOpeningDate: toDateInput(project.targetOpeningDate),
    retentionEndDate: toDateInput(project.retentionEndDate),
    status: project.status,
    existingItems: project.existingItems.map((item) => ({
      itemType: item.itemType,
      value: item.value,
      note: item.note ?? "",
    })),
    requireReviewBeforeDone: project.requireReviewBeforeDone,
    requirePhotoPerDeliveryItem: project.requirePhotoPerDeliveryItem,
    requireAfterPhotoToComplete: project.requireAfterPhotoToComplete,
  };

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

        <div className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6">
          <h2 className="mb-4 text-sm font-semibold text-zinc-900">
            Informasi & Aturan Proyek
          </h2>
          <ProjectForm
            mode="edit"
            initialData={initialData}
            categoryOptions={categoryParams.map((p) => p.label)}
            projectTypeOptions={typeParams.map((p) => p.label)}
            existingItemTypeOptions={existingItemParams.map((p) => p.label)}
          />
        </div>

        <ProjectSettingsPanel
          projectId={project.id}
          projectName={project.name}
          specialtyOptions={specialtyParams.map((p) => p.label)}
          members={members.map((m) => ({
            id: m.id,
            userId: m.userId,
            name: m.user.name,
            email: m.user.email,
            userRole: m.user.role,
            projectRole: m.projectRole,
          }))}
          assignableUsers={assignableUsers}
          workers={workers}
        />
      </div>
    </AppShell>
  );
}
