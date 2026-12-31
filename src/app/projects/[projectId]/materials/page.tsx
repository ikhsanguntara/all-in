import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { ProjectMaterialsPanel } from "@/components/materials/ProjectMaterialsPanel";
import { ProjectTabs } from "@/components/projects/ProjectTabs";
import { AuthError, requirePageAuth, requireProjectAccess } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ProjectMaterialsPage({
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
  const [project, catalogMaterials, projectStocks, deliveries, attachments, movements] =
    await Promise.all([
      db.project.findUniqueOrThrow({
        where: { id: projectId },
        select: {
          id: true,
          name: true,
          mallName: true,
          unitCode: true,
          requirePhotoPerDeliveryItem: true,
        },
      }),
      db.material.findMany({
        where: { isActive: true },
        orderBy: { sku: "asc" },
        select: {
          id: true,
          sku: true,
          name: true,
          unit: true,
          centralStockQty: true,
        },
      }),
      db.projectMaterial.findMany({
        where: { projectId },
        include: {
          material: { select: { sku: true, name: true, unit: true } },
        },
        orderBy: { material: { sku: "asc" } },
      }),
      db.delivery.findMany({
        where: { projectId },
        include: {
          items: {
            include: {
              material: { select: { sku: true, name: true, unit: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      db.attachment.findMany({
        where: {
          projectId,
          entityType: { in: ["DELIVERY_DOC", "DELIVERY_ITEM"] },
        },
        select: {
          id: true,
          entityType: true,
          entityId: true,
          stage: true,
          caption: true,
        },
        orderBy: { createdAt: "asc" },
      }),
      db.stockMovement.findMany({
        where: { projectId },
        include: {
          material: { select: { sku: true, name: true, unit: true } },
          createdBy: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
    ]);

  return (
    <AppShell user={session.user} activeProjectId={project.id} projectName={project.name}>
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {project.name}
          </h1>
          <p className="text-sm text-zinc-400">
            {project.mallName} — Unit {project.unitCode}
          </p>
        </div>

        <ProjectTabs projectId={project.id} userRole={session.user.role} />

        <ProjectMaterialsPanel
          projectId={project.id}
          userRole={session.user.role}
          requirePhotoPerDeliveryItem={project.requirePhotoPerDeliveryItem}
          catalogMaterials={catalogMaterials.map((m) => ({
            id: m.id,
            sku: m.sku,
            name: m.name,
            unit: m.unit,
            centralStockQty: Number(m.centralStockQty),
          }))}
          projectStocks={projectStocks.map((s) => ({
            id: s.id,
            materialId: s.materialId,
            sku: s.material.sku,
            name: s.material.name,
            unit: s.material.unit,
            siteStockQty: Number(s.siteStockQty),
            minStock: Number(s.minStock),
          }))}
          deliveries={deliveries.map((d) => ({
            id: d.id,
            deliveryCode: d.deliveryCode,
            status: d.status,
            scheduledDate: d.scheduledDate.toISOString(),
            loadingSlot: d.loadingSlot,
            driverName: d.driverName,
            vehiclePlate: d.vehiclePlate,
            gatePassStatus: d.gatePassStatus,
            shippedAt: d.shippedAt ? d.shippedAt.toISOString() : null,
            receivedAt: d.receivedAt ? d.receivedAt.toISOString() : null,
            notes: d.notes,
            items: d.items.map((item) => ({
              id: item.id,
              materialId: item.materialId,
              sku: item.material.sku,
              materialName: item.material.name,
              unit: item.material.unit,
              supplyBy: item.supplyBy,
              qty: Number(item.qty),
              receivedQty:
                item.receivedQty !== null ? Number(item.receivedQty) : null,
              condition: item.condition,
              note: item.note,
            })),
          }))}
          attachments={attachments}
          movements={movements.map((mv) => ({
            id: mv.id,
            materialName: mv.material.name,
            sku: mv.material.sku,
            unit: mv.material.unit,
            scope: mv.scope,
            type: mv.type,
            qty: Number(mv.qty),
            stockAfter: Number(mv.stockAfter),
            referenceNote: mv.referenceNote,
            createdByName: mv.createdBy.name,
            createdAt: mv.createdAt.toISOString(),
          }))}
        />
      </div>
    </AppShell>
  );
}
