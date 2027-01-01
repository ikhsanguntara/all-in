import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { PreparingMaterialPanel } from "@/components/materials/PreparingMaterialPanel";
import { ProjectTabs } from "@/components/projects/ProjectTabs";
import { AuthError, requirePageAuth, requireProjectAccess } from "@/lib/auth";
import { type DeliveryStatus } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { getActiveParamsByGroup } from "@/lib/params";

export const dynamic = "force-dynamic";

export default async function ProjectPreparingPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await requirePageAuth();
  const { projectId } = await params;
  const { tab } = await searchParams;
  const initialTab = tab === "request" ? "request" : "spec";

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
    specs,
    requests,
    deliveries,
    otherProjects,
    inventoryTools,
    specAttachments,
    categoryParams,
    unitParams,
  ] = await Promise.all([
    db.project.findUniqueOrThrow({
      where: { id: projectId },
      select: { id: true, name: true, mallName: true, unitCode: true },
    }),
    db.projectMaterialSpec.findMany({
      where: { projectId },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),
    db.projectMaterialRequest.findMany({
      where: { projectId },
      include: { requestedBy: { select: { name: true } } },
      orderBy: [{ category: "asc" }, { createdAt: "desc" }],
    }),
    db.delivery.findMany({
      where: { projectId, status: { not: "CANCELLED" } },
      orderBy: { createdAt: "desc" },
      select: {
        deliveryCode: true,
        status: true,
        items: {
          select: {
            inventoryItemId: true,
            itemCode: true,
            itemName: true,
            qty: true,
          },
        },
      },
    }),
    db.project.findMany({
      where: { id: { not: projectId } },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        name: true,
        mallName: true,
        _count: { select: { materialSpecs: true } },
      },
    }),
    db.inventoryItem.findMany({
      where: { isActive: true, condition: "GOOD" },
      orderBy: { code: "asc" },
      select: { id: true, code: true, name: true, unit: true, qty: true },
    }),
    db.attachment.findMany({
      where: { projectId, entityType: "MATERIAL_SPEC" },
      orderBy: { createdAt: "asc" },
      select: { id: true, entityId: true, caption: true },
    }),
    getActiveParamsByGroup("KATEGORI_KEBUTUHAN_MATERIAL"),
    getActiveParamsByGroup("UNIT_SATUAN"),
  ]);

  // Hitung qty & status terbaru di DO per inventoryItemId atau nama item
  const doByInventory = new Map<
    string,
    { qty: number; status: DeliveryStatus; code: string }
  >();
  const doByName = new Map<
    string,
    { qty: number; status: DeliveryStatus; code: string }
  >();

  for (const d of deliveries) {
    for (const item of d.items) {
      const q = Number(item.qty);
      if (item.inventoryItemId) {
        const prev = doByInventory.get(item.inventoryItemId);
        doByInventory.set(item.inventoryItemId, {
          qty: (prev?.qty ?? 0) + q,
          status: prev?.status ?? d.status,
          code: prev?.code ?? d.deliveryCode,
        });
      }
      const key = item.itemName.trim().toLowerCase();
      if (key) {
        const prevName = doByName.get(key);
        doByName.set(key, {
          qty: (prevName?.qty ?? 0) + q,
          status: prevName?.status ?? d.status,
          code: prevName?.code ?? d.deliveryCode,
        });
      }
    }
  }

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
            {project.mallName} — Unit {project.unitCode} · Preparing Material
          </p>
        </div>

        <ProjectTabs projectId={project.id} userRole={session.user.role} />

        <PreparingMaterialPanel
          projectId={project.id}
          userId={session.user.id}
          userRole={session.user.role}
          initialTab={initialTab}
          specs={specs.map((s) => ({
            id: s.id,
            category: s.category,
            itemName: s.itemName,
            brand: s.brand,
            code: s.code,
            specification: s.specification,
            locationArea: s.locationArea,
            supplier: s.supplier,
            pic: s.pic,
            qty: s.qty !== null ? Number(s.qty) : null,
            unit: s.unit,
            price: s.price !== null ? Number(s.price) : null,
            sampleStatus: s.sampleStatus,
            orderStatus: s.orderStatus,
            note: s.note,
          }))}
          specAttachments={specAttachments}
          requests={requests.map((r) => {
            const doInfo = r.inventoryItemId
              ? doByInventory.get(r.inventoryItemId)
              : doByName.get(r.itemName.trim().toLowerCase());
            return {
              id: r.id,
              category: r.category,
              requestType: r.requestType,
              inventoryItemId: r.inventoryItemId,
              itemName: r.itemName,
              qty: Number(r.qty),
              unit: r.unit,
              note: r.note,
              status: r.status,
              requestedById: r.requestedById,
              requestedByName: r.requestedBy.name,
              doQty: doInfo?.qty ?? 0,
              doLatestStatus: doInfo?.status ?? null,
              doLatestCode: doInfo?.code ?? null,
            };
          })}
          referenceProjects={otherProjects
            .filter((p) => p._count.materialSpecs > 0)
            .map((p) => ({
              id: p.id,
              name: p.name,
              mallName: p.mallName,
              specCount: p._count.materialSpecs,
            }))}
          inventoryTools={inventoryTools}
          requestCategoryOptions={categoryParams.map((p) => p.label)}
          unitOptions={unitParams.map((p) => p.label)}
        />
      </div>
    </AppShell>
  );
}
