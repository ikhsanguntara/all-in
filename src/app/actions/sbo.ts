"use server";

import { revalidatePath } from "next/cache";
import { type ActionResult, handleActionError } from "@/lib/action-utils";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth, requireProjectAccess, requireRole } from "@/lib/auth";
import { MANAGER_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import {
  createSboItemSchema,
  deleteSboItemSchema,
  updateSboItemSchema,
} from "@/lib/validators/sbo";

export async function createSboItemAction(
  input: Record<string, unknown>
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = createSboItemSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data material Supply by Owner belum valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const d = parsed.data;
    await requireProjectAccess(session, d.projectId);
    const db = getDb();

    const created = await db.$transaction(async (tx) => {
      const item = await tx.projectSboItem.create({
        data: {
          projectId: d.projectId,
          itemName: d.itemName,
          qty: d.qty,
          receivedQty: d.receivedQty,
          unit: d.unit,
          clientDoNumber: d.clientDoNumber,
          receivedDate: d.receivedDate,
          condition: d.condition,
          note: d.note,
          createdById: session.user.id,
        },
        select: {
          id: true,
          itemName: true,
          qty: true,
          receivedQty: true,
          unit: true,
          condition: true,
        },
      });

      await recordAuditLog(tx, {
        projectId: d.projectId,
        entityType: "SBO_ITEM",
        entityId: item.id,
        action: "CREATE",
        newValue: {
          itemName: item.itemName,
          qty: Number(item.qty),
          receivedQty: Number(item.receivedQty),
          unit: item.unit,
          condition: item.condition,
        },
        userId: session.user.id,
      });

      return item;
    });

    revalidatePath(`/projects/${d.projectId}/sbo`);
    return { success: true, data: { id: created.id } };
  } catch (error) {
    return handleActionError(error, "sbo", "createSboItemAction");
  }
}

export async function updateSboItemAction(input: {
  projectId: string;
  sboItemId: string;
  itemName?: string;
  qty?: number | string;
  receivedQty?: number | string;
  unit?: string;
  condition: string;
  clientDoNumber?: string | null;
  receivedDate?: string | null;
  note?: string | null;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = updateSboItemSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ??
          "Data pembaruan item SBO belum valid.",
      };
    }

    const d = parsed.data;
    await requireProjectAccess(session, d.projectId);
    const db = getDb();

    const existing = await db.projectSboItem.findFirst({
      where: { id: d.sboItemId, projectId: d.projectId },
      select: {
        id: true,
        itemName: true,
        qty: true,
        receivedQty: true,
        unit: true,
        condition: true,
        clientDoNumber: true,
        receivedDate: true,
        note: true,
      },
    });
    if (!existing) {
      return { success: false, error: "Item SBO tidak ditemukan." };
    }

    await db.$transaction(async (tx) => {
      await tx.projectSboItem.update({
        where: { id: d.sboItemId },
        data: {
          ...(d.itemName !== undefined ? { itemName: d.itemName } : {}),
          ...(d.qty !== undefined ? { qty: d.qty } : {}),
          ...(d.receivedQty !== undefined ? { receivedQty: d.receivedQty } : {}),
          ...(d.unit !== undefined ? { unit: d.unit } : {}),
          ...(input.receivedDate !== undefined
            ? { receivedDate: d.receivedDate }
            : {}),
          condition: d.condition,
          clientDoNumber: d.clientDoNumber,
          note: d.note,
        },
      });

      await recordAuditLog(tx, {
        projectId: d.projectId,
        entityType: "SBO_ITEM",
        entityId: d.sboItemId,
        action: "UPDATE",
        oldValue: {
          itemName: existing.itemName,
          qty: Number(existing.qty),
          receivedQty: Number(existing.receivedQty),
          unit: existing.unit,
          condition: existing.condition,
          clientDoNumber: existing.clientDoNumber,
          note: existing.note,
        },
        newValue: {
          itemName: d.itemName ?? existing.itemName,
          qty: d.qty ?? Number(existing.qty),
          receivedQty: d.receivedQty ?? Number(existing.receivedQty),
          unit: d.unit ?? existing.unit,
          condition: d.condition,
          clientDoNumber: d.clientDoNumber ?? null,
          note: d.note ?? null,
        },
        userId: session.user.id,
      });
    });

    revalidatePath(`/projects/${d.projectId}/sbo`);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "sbo", "updateSboItemAction");
  }
}

export async function deleteSboItemAction(input: {
  projectId: string;
  sboItemId: string;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = deleteSboItemSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Input hapus SBO tidak valid." };
    }

    const { projectId, sboItemId } = parsed.data;
    await requireProjectAccess(session, projectId);
    const db = getDb();

    const existing = await db.projectSboItem.findFirst({
      where: { id: sboItemId, projectId },
      select: { id: true, itemName: true },
    });
    if (!existing) {
      return { success: false, error: "Item SBO tidak ditemukan." };
    }

    await db.$transaction(async (tx) => {
      await tx.projectSboItem.deleteMany({
        where: { id: sboItemId, projectId },
      });

      await recordAuditLog(tx, {
        projectId,
        entityType: "SBO_ITEM",
        entityId: sboItemId,
        action: "DELETE",
        oldValue: { itemName: existing.itemName },
        userId: session.user.id,
      });
    });

    revalidatePath(`/projects/${projectId}/sbo`);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "sbo", "deleteSboItemAction");
  }
}
