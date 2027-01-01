"use server";

import { revalidatePath } from "next/cache";
import { type ActionResult, handleActionError } from "@/lib/action-utils";
import { requireAuth, requireProjectAccess, requireRole } from "@/lib/auth";
import {
  MANAGER_ROLES,
  WAREHOUSE_ROLES,
  WORKSHOP_ROLES,
} from "@/lib/constants";
import { getDb } from "@/lib/db";
import {
  copyWorkshopItemsSchema,
  createWorkshopItemSchema,
  reviewWorkshopItemSchema,
  shipWorkshopItemSchema,
  updateWorkshopProgressSchema,
} from "@/lib/validators/workshop";

function revalidateWorkshop(projectId: string) {
  revalidatePath(`/projects/${projectId}/workshop`);
  revalidatePath(`/projects/${projectId}/photos`);
  revalidatePath(`/projects/${projectId}`);
}

export async function createWorkshopItemAction(
  input: Record<string, unknown>
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = createWorkshopItemSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data barang workshop tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const d = parsed.data;
    await requireProjectAccess(session, d.projectId);
    const db = getDb();

    const created = await db.$transaction(async (tx) => {
      const item = await tx.workshopItem.create({
        data: {
          projectId: d.projectId,
          code: d.code,
          name: d.name,
          spec: d.spec,
          qty: d.qty,
          unit: d.unit,
          targetDate: d.targetDate,
          status: "SHOP_DRAWING",
          progressPct: 0,
          createdById: session.user.id,
        },
        select: { id: true, code: true, name: true },
      });

      await tx.auditLog.create({
        data: {
          projectId: d.projectId,
          entityType: "WORKSHOP_ITEM",
          entityId: item.id,
          action: "CREATE",
          newValue: { code: item.code, name: item.name, qty: d.qty },
          userId: session.user.id,
        },
      });

      return item;
    });

    revalidateWorkshop(d.projectId);
    return { success: true, data: { id: created.id } };
  } catch (error) {
    return handleActionError(error, "workshop", "createWorkshopItemAction");
  }
}

export async function copyWorkshopItemsAction(input: {
  projectId: string;
  sourceProjectId: string;
}): Promise<ActionResult<{ copiedCount: number }>> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = copyWorkshopItemsSchema.safeParse(input);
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
    const sourceItems = await db.workshopItem.findMany({
      where: { projectId: sourceProjectId },
      orderBy: { createdAt: "asc" },
    });

    if (sourceItems.length === 0) {
      return {
        success: false,
        error: "Proyek referensi belum memiliki item produksi workshop.",
      };
    }

    await db.$transaction(async (tx) => {
      await tx.workshopItem.createMany({
        data: sourceItems.map((s) => ({
          projectId,
          code: s.code,
          name: s.name,
          spec: s.spec,
          qty: s.qty,
          unit: s.unit,
          pmNote: s.pmNote,
          status: "SHOP_DRAWING",
          progressPct: 0,
          createdById: session.user.id,
        })),
      });

      await tx.auditLog.create({
        data: {
          projectId,
          entityType: "WORKSHOP_ITEM",
          entityId: projectId,
          action: "COPY_FROM_PROJECT",
          newValue: { sourceProjectId, copiedCount: sourceItems.length },
          userId: session.user.id,
        },
      });
    });

    revalidateWorkshop(projectId);
    return { success: true, data: { copiedCount: sourceItems.length } };
  } catch (error) {
    return handleActionError(error, "workshop", "copyWorkshopItemsAction");
  }
}

export async function updateWorkshopProgressAction(input: {
  projectId: string;
  itemId: string;
  progressPct: number | string;
  status: string;
  workshopNote?: string | null;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, WORKSHOP_ROLES);

    const parsed = updateWorkshopProgressSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data progres workshop tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const { projectId, itemId, progressPct, status, workshopNote } =
      parsed.data;
    await requireProjectAccess(session, projectId);
    const db = getDb();

    if (
      status !== "SHOP_DRAWING" &&
      status !== "IN_PRODUCTION" &&
      status !== "FINISHING" &&
      status !== "QC_WORKSHOP"
    ) {
      return {
        success: false,
        error:
          "Workshop hanya dapat mengubah status ke Shop Drawing, Produksi, Finishing, atau Menunggu Validasi PM.",
      };
    }

    const existing = await db.workshopItem.findFirst({
      where: { id: itemId, projectId },
      select: { id: true, status: true, progressPct: true },
    });

    if (!existing) {
      return { success: false, error: "Barang workshop tidak ditemukan." };
    }

    if (
      existing.status === "READY_TO_SHIP" ||
      existing.status === "SHIPPED"
    ) {
      return {
        success: false,
        error: "Barang sudah disetujui siap kirim / dikirim.",
      };
    }

    if (status === "QC_WORKSHOP") {
      const photo = await db.attachment.findFirst({
        where: {
          projectId,
          entityType: "WORKSHOP_ITEM",
          entityId: existing.id,
        },
        select: { id: true },
      });
      if (!photo) {
        return {
          success: false,
          error:
            "Wajib unggah minimal 1 foto hasil produksi sebelum mengajukan validasi PM.",
        };
      }
    }

    const nextPct = status === "QC_WORKSHOP" ? 100 : progressPct;

    await db.$transaction(async (tx) => {
      await tx.workshopItem.update({
        where: { id: existing.id },
        data: {
          progressPct: nextPct,
          status,
          workshopNote,
        },
      });

      await tx.auditLog.create({
        data: {
          projectId,
          entityType: "WORKSHOP_ITEM",
          entityId: existing.id,
          action: "WORKSHOP_UPDATE",
          oldValue: {
            status: existing.status,
            progressPct: existing.progressPct,
          },
          newValue: { status, progressPct: nextPct, workshopNote },
          userId: session.user.id,
        },
      });
    });

    revalidateWorkshop(projectId);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "workshop", "updateWorkshopProgressAction");
  }
}

export async function reviewWorkshopItemAction(input: {
  projectId: string;
  itemId: string;
  decision: "APPROVE" | "REVISE";
  pmNote?: string | null;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = reviewWorkshopItemSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Input validasi PM tidak valid." };
    }

    const { projectId, itemId, decision, pmNote } = parsed.data;
    if (decision === "REVISE" && !pmNote) {
      return {
        success: false,
        error: "Catatan revisi wajib diisi saat mengembalikan barang ke workshop.",
      };
    }

    await requireProjectAccess(session, projectId);
    const db = getDb();

    const existing = await db.workshopItem.findFirst({
      where: { id: itemId, projectId },
      select: { id: true, status: true },
    });

    if (!existing) {
      return { success: false, error: "Barang workshop tidak ditemukan." };
    }

    const nextStatus = decision === "APPROVE" ? "READY_TO_SHIP" : "REVISION";
    const nextPct = decision === "APPROVE" ? 100 : 85;

    await db.$transaction(async (tx) => {
      await tx.workshopItem.update({
        where: { id: existing.id },
        data: {
          status: nextStatus,
          progressPct: nextPct,
          pmNote,
        },
      });

      await tx.auditLog.create({
        data: {
          projectId,
          entityType: "WORKSHOP_ITEM",
          entityId: existing.id,
          action: decision === "APPROVE" ? "PM_APPROVE_SHIP" : "PM_REVISE",
          oldValue: { status: existing.status },
          newValue: { status: nextStatus, pmNote },
          userId: session.user.id,
        },
      });
    });

    revalidateWorkshop(projectId);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "workshop", "reviewWorkshopItemAction");
  }
}

export async function markWorkshopShippedAction(input: {
  projectId: string;
  itemId: string;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, WAREHOUSE_ROLES);

    const parsed = shipWorkshopItemSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Input tidak valid." };
    }

    const { projectId, itemId } = parsed.data;
    await requireProjectAccess(session, projectId);
    const db = getDb();

    const updated = await db.workshopItem.updateMany({
      where: { id: itemId, projectId, status: "READY_TO_SHIP" },
      data: { status: "SHIPPED" },
    });

    if (updated.count === 0) {
      return {
        success: false,
        error: "Hanya barang berstatus Siap Kirim yang dapat ditandai Dikirim.",
      };
    }

    revalidateWorkshop(projectId);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "workshop", "markWorkshopShippedAction");
  }
}
