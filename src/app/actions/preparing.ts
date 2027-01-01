"use server";

import { revalidatePath } from "next/cache";
import { type ActionResult, handleActionError } from "@/lib/action-utils";
import { requireAuth, requireProjectAccess, requireRole } from "@/lib/auth";
import { FIELD_ROLES, MANAGER_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import {
  copyMaterialSpecsSchema,
  createMaterialRequestSchema,
  createMaterialSpecSchema,
  deleteMaterialRequestSchema,
  deleteMaterialSpecSchema,
  updateMaterialRequestStatusSchema,
  updateMaterialSpecStatusSchema,
} from "@/lib/validators/preparing";

export async function createMaterialSpecAction(
  input: Record<string, unknown>
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = createMaterialSpecSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data material list belum valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const data = parsed.data;
    await requireProjectAccess(session, data.projectId);
    const db = getDb();

    const maxSort = await db.projectMaterialSpec.aggregate({
      where: { projectId: data.projectId },
      _max: { sortOrder: true },
    });

    const created = await db.projectMaterialSpec.create({
      data: {
        projectId: data.projectId,
        category: data.category,
        itemName: data.itemName,
        brand: data.brand ?? null,
        code: data.code ?? null,
        specification: data.specification,
        locationArea: data.locationArea ?? null,
        supplier: data.supplier ?? null,
        pic: data.pic ?? null,
        qty: data.qty ?? null,
        unit: data.unit ?? null,
        price: data.price ?? null,
        sampleStatus: data.sampleStatus ?? null,
        orderStatus: data.orderStatus,
        note: data.note ?? null,
        sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
      },
      select: { id: true },
    });

    revalidatePath(`/projects/${data.projectId}/preparing`);
    return { success: true, data: { id: created.id } };
  } catch (error) {
    return handleActionError(error, "preparing", "createMaterialSpecAction");
  }
}

export async function updateMaterialSpecStatusAction(input: {
  projectId: string;
  specId: string;
  orderStatus: string;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = updateMaterialSpecStatusSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Status order tidak valid." };
    }

    const { projectId, specId, orderStatus } = parsed.data;
    await requireProjectAccess(session, projectId);
    const db = getDb();

    const existing = await db.projectMaterialSpec.findFirst({
      where: { id: specId, projectId },
      select: { id: true },
    });
    if (!existing) {
      return { success: false, error: "Item material list tidak ditemukan." };
    }

    await db.projectMaterialSpec.update({
      where: { id: specId },
      data: { orderStatus },
    });

    revalidatePath(`/projects/${projectId}/preparing`);
    return { success: true };
  } catch (error) {
    return handleActionError(
      error,
      "preparing",
      "updateMaterialSpecStatusAction"
    );
  }
}

export async function deleteMaterialSpecAction(input: {
  projectId: string;
  specId: string;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = deleteMaterialSpecSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Input hapus tidak valid." };
    }

    const { projectId, specId } = parsed.data;
    await requireProjectAccess(session, projectId);
    const db = getDb();

    await db.projectMaterialSpec.deleteMany({
      where: { id: specId, projectId },
    });

    revalidatePath(`/projects/${projectId}/preparing`);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "preparing", "deleteMaterialSpecAction");
  }
}

export async function copyMaterialSpecsAction(input: {
  projectId: string;
  sourceProjectId: string;
}): Promise<ActionResult<{ copiedCount: number }>> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = copyMaterialSpecsSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Proyek referensi belum dipilih." };
    }

    const { projectId, sourceProjectId } = parsed.data;
    if (projectId === sourceProjectId) {
      return {
        success: false,
        error: "Proyek referensi harus berbeda dengan proyek saat ini.",
      };
    }

    await Promise.all([
      requireProjectAccess(session, projectId),
      requireProjectAccess(session, sourceProjectId),
    ]);

    const db = getDb();
    const sourceSpecs = await db.projectMaterialSpec.findMany({
      where: { projectId: sourceProjectId },
      orderBy: { sortOrder: "asc" },
    });

    if (sourceSpecs.length === 0) {
      return {
        success: false,
        error: "Proyek referensi belum memiliki item Material List.",
      };
    }

    const maxSort = await db.projectMaterialSpec.aggregate({
      where: { projectId },
      _max: { sortOrder: true },
    });
    const baseOrder = maxSort._max.sortOrder ?? 0;

    await db.projectMaterialSpec.createMany({
      data: sourceSpecs.map((s, idx) => ({
        projectId,
        category: s.category,
        itemName: s.itemName,
        brand: s.brand,
        code: s.code,
        specification: s.specification,
        locationArea: s.locationArea,
        supplier: s.supplier,
        pic: s.pic,
        qty: s.qty,
        unit: s.unit,
        price: s.price,
        sampleStatus: s.sampleStatus,
        orderStatus: "NEED_ORDER",
        note: s.note,
        sortOrder: baseOrder + idx + 1,
      })),
    });

    revalidatePath(`/projects/${projectId}/preparing`);
    return { success: true, data: { copiedCount: sourceSpecs.length } };
  } catch (error) {
    return handleActionError(error, "preparing", "copyMaterialSpecsAction");
  }
}

export async function createMaterialRequestAction(
  input: Record<string, unknown>
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await requireAuth();
    requireRole(session, FIELD_ROLES);

    const parsed = createMaterialRequestSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data pengajuan kebutuhan belum valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const data = parsed.data;
    await requireProjectAccess(session, data.projectId);
    const db = getDb();

    let resolvedName = data.itemName;
    let resolvedUnit = data.unit || "pcs";
    let resolvedInventoryId: string | null = null;

    if (data.requestType === "TOOL" && data.inventoryItemId) {
      const inv = await db.inventoryItem.findUnique({
        where: { id: data.inventoryItemId },
        select: { id: true, code: true, name: true, unit: true, isActive: true },
      });
      if (!inv || !inv.isActive) {
        return {
          success: false,
          error: "Alat kerja dari Master Inventaris tidak ditemukan atau nonaktif.",
        };
      }
      resolvedInventoryId = inv.id;
      resolvedName = `${inv.code} — ${inv.name}`;
      resolvedUnit = inv.unit;
    }

    const created = await db.projectMaterialRequest.create({
      data: {
        projectId: data.projectId,
        category: data.category,
        requestType: data.requestType,
        inventoryItemId: resolvedInventoryId,
        itemName: resolvedName,
        qty: data.qty,
        unit: resolvedUnit,
        note: data.note ?? null,
        status: "PROPOSED",
        requestedById: session.user.id,
      },
      select: { id: true },
    });

    revalidatePath(`/projects/${data.projectId}/preparing`);
    return { success: true, data: { id: created.id } };
  } catch (error) {
    return handleActionError(error, "preparing", "createMaterialRequestAction");
  }
}

export async function updateMaterialRequestStatusAction(input: {
  projectId: string;
  requestId: string;
  status: string;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = updateMaterialRequestStatusSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Status pengajuan tidak valid." };
    }

    const { projectId, requestId, status } = parsed.data;
    await requireProjectAccess(session, projectId);
    const db = getDb();

    const existing = await db.projectMaterialRequest.findFirst({
      where: { id: requestId, projectId },
      select: { id: true },
    });
    if (!existing) {
      return { success: false, error: "Pengajuan kebutuhan tidak ditemukan." };
    }

    await db.projectMaterialRequest.update({
      where: { id: requestId },
      data: { status },
    });

    revalidatePath(`/projects/${projectId}/preparing`);
    return { success: true };
  } catch (error) {
    return handleActionError(
      error,
      "preparing",
      "updateMaterialRequestStatusAction"
    );
  }
}

export async function deleteMaterialRequestAction(input: {
  projectId: string;
  requestId: string;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, FIELD_ROLES);

    const parsed = deleteMaterialRequestSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Input hapus pengajuan tidak valid." };
    }

    const { projectId, requestId } = parsed.data;
    await requireProjectAccess(session, projectId);
    const db = getDb();

    const existing = await db.projectMaterialRequest.findFirst({
      where: { id: requestId, projectId },
      select: { id: true, requestedById: true },
    });
    if (!existing) {
      return { success: false, error: "Pengajuan tidak ditemukan." };
    }

    if (
      !MANAGER_ROLES.includes(session.user.role) &&
      existing.requestedById !== session.user.id
    ) {
      return {
        success: false,
        error: "Anda hanya dapat menghapus pengajuan milik sendiri.",
      };
    }

    await db.projectMaterialRequest.delete({ where: { id: requestId } });
    revalidatePath(`/projects/${projectId}/preparing`);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "preparing", "deleteMaterialRequestAction");
  }
}
