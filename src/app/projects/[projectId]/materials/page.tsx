import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { ProjectMaterialsPanel } from "@/components/materials/ProjectMaterialsPanel";
import { SboPanel } from "@/components/materials/SboPanel";
import { ProjectTabs } from "@/components/projects/ProjectTabs";
import { AuthError, requirePageAuth, requireProjectAccess } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getActiveParamsByGroup } from "@/lib/params";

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
  const [
    project,
    catalogMaterials,
    projectStocks,
    deliveries,
    attachments,
    movements,
    workshopItems,
    inventoryItems,
    sboItems,
    unitParams,
  ] = await Promise.all([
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
              workshopItem: { select: { status: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      db.attachment.findMany({
        where: {
          projectId,
          entityType: { in: ["DELIVERY_DOC", "DELIVERY_ITEM", "SBO_ITEM"] },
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
      db.workshopItem.findMany({
        where: { projectId },
        orderBy: [{ status: "asc" }, { code: "asc" }],
        select: {
          id: true,
          code: true,
          name: true,
          qty: true,
          unit: true,
          status: true,
        },
      }),
      db.inventoryItem.findMany({
        where: { isActive: true, condition: "GOOD" },
        orderBy: { code: "asc" },
        select: {
          id: true,
          code: true,
          name: true,
          qty: true,
          unit: true,
        },
      }),
      db.projectSboItem.findMany({
        where: { projectId },
        orderBy: { createdAt: "desc" },
      }),
      getActiveParamsByGroup("UNIT_SATUAN"),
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

        <ProjectMaterialsPanel
          projectId={project.id}
          userRole={session.user.role}
          requirePhotoPerDeliveryItem={project.requirePhotoPerDeliveryItem}
          unitOptions={unitParams.map((u) => u.label)}
          workshopItems={workshopItems.map((w) => ({
            id: w.id,
            code: w.code,
            name: w.name,
            qty: Number(w.qty),
            unit: w.unit,
            status: w.status,
          }))}
          inventoryItems={inventoryItems}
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
              sourceType: item.sourceType,
              materialId: item.materialId,
              workshopItemId: item.workshopItemId,
              workshopStatus: item.workshopItem?.status ?? null,
              sku: item.itemCode ?? item.material?.sku ?? "-",
              materialName: item.itemName || item.material?.name || "-",
              unit: item.itemUnit || item.material?.unit || "pcs",
              supplyBy: item.supplyBy,
              qty: Number(item.qty),
              loadedQty:
                item.loadedQty !== null ? Number(item.loadedQty) : null,
              dispatchStatus: item.dispatchStatus,
              dispatchNote: item.dispatchNote,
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

        <SboPanel
          projectId={project.id}
          userRole={session.user.role}
          unitOptions={unitParams.map((p) => p.label)}
          items={sboItems.map((s) => ({
            id: s.id,
            itemName: s.itemName,
            qty: Number(s.qty),
            unit: s.unit,
            clientDoNumber: s.clientDoNumber,
            receivedDate: s.receivedDate ? s.receivedDate.toISOString() : null,
            condition: s.condition,
            note: s.note,
          }))}
          attachments={attachments
            .filter((a) => a.entityType === "SBO_ITEM")
            .map((a) => ({
              id: a.id,
              entityId: a.entityId,
              caption: a.caption,
            }))}
        />
      </div>
    </AppShell>
  );
}
