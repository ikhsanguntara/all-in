"use server";

import { revalidatePath } from "next/cache";
import { type ActionResult, handleActionError } from "@/lib/action-utils";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth, requireRole } from "@/lib/auth";
import { WAREHOUSE_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import {
  createInventoryItemSchema,
  toggleInventoryItemStatusSchema,
  updateInventoryItemSchema,
} from "@/lib/validators/inventory";

export async function createInventoryItemAction(
  input: Record<string, unknown>
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await requireAuth();
    requireRole(session, WAREHOUSE_ROLES);

    const parsed = createInventoryItemSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data item inventaris belum valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const data = parsed.data;
    const db = getDb();

    const existing = await db.inventoryItem.findUnique({
      where: { code: data.code },
      select: { id: true },
    });
    if (existing) {
      return {
        success: false,
        error: `Kode inventaris ${data.code} sudah terdaftar.`,
      };
    }

    const created = await db.$transaction(async (tx) => {
      const item = await tx.inventoryItem.create({
        data: {
          code: data.code,
          name: data.name,
          category: data.category,
          unit: data.unit,
          qty: data.qty,
          condition: data.condition,
          location: data.location,
          note: data.note,
        },
        select: { id: true, code: true, name: true },
      });

      await tx.auditLog.create({
        data: {
          entityType: "INVENTORY_ITEM",
          entityId: item.id,
          action: "CREATE",
          newValue: {
            code: item.code,
            name: item.name,
            qty: data.qty,
            condition: data.condition,
          },
          userId: session.user.id,
        },
      });

      return item;
    });

    revalidatePath("/inventory");
    return { success: true, data: { id: created.id } };
  } catch (error) {
    return handleActionError(error, "inventory", "createInventoryItemAction");
  }
}

export async function updateInventoryItemAction(
  input: Record<string, unknown>
): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, WAREHOUSE_ROLES);

    const parsed = updateInventoryItemSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data pembaruan inventaris belum valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const data = parsed.data;
    const db = getDb();

    const existing = await db.inventoryItem.findUnique({
      where: { id: data.id },
      select: { id: true, code: true, qty: true, condition: true },
    });
    if (!existing) {
      return { success: false, error: "Item inventaris tidak ditemukan." };
    }

    if (existing.code !== data.code) {
      const dup = await db.inventoryItem.findUnique({
        where: { code: data.code },
        select: { id: true },
      });
      if (dup) {
        return {
          success: false,
          error: `Kode inventaris ${data.code} sudah digunakan item lain.`,
        };
      }
    }

    await db.$transaction(async (tx) => {
      await tx.inventoryItem.update({
        where: { id: data.id },
        data: {
          code: data.code,
          name: data.name,
          category: data.category,
          unit: data.unit,
          qty: data.qty,
          condition: data.condition,
          location: data.location,
          note: data.note,
          isActive: data.isActive,
        },
      });

      await tx.auditLog.create({
        data: {
          entityType: "INVENTORY_ITEM",
          entityId: data.id,
          action: "UPDATE",
          oldValue: {
            code: existing.code,
            qty: existing.qty,
            condition: existing.condition,
          },
          newValue: {
            code: data.code,
            qty: data.qty,
            condition: data.condition,
          },
          userId: session.user.id,
        },
      });
    });

    revalidatePath("/inventory");
    return { success: true };
  } catch (error) {
    return handleActionError(error, "inventory", "updateInventoryItemAction");
  }
}

export async function toggleInventoryItemStatusAction(input: {
  id: string;
  isActive: boolean;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, WAREHOUSE_ROLES);

    const parsed = toggleInventoryItemStatusSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Input status inventaris tidak valid." };
    }

    const db = getDb();
    await db.$transaction(async (tx) => {
      const updated = await tx.inventoryItem.update({
        where: { id: parsed.data.id },
        data: { isActive: parsed.data.isActive },
        select: { id: true, code: true, name: true, isActive: true },
      });

      await recordAuditLog(tx, {
        entityType: "INVENTORY_ITEM",
        entityId: updated.id,
        action: "STATUS_CHANGE",
        newValue: {
          code: updated.code,
          name: updated.name,
          isActive: updated.isActive,
        },
        userId: session.user.id,
      });
    });

    revalidatePath("/inventory");
    return { success: true };
  } catch (error) {
    return handleActionError(
      error,
      "inventory",
      "toggleInventoryItemStatusAction"
    );
  }
}
