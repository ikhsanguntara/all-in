"use server";

import { revalidatePath } from "next/cache";
import { type ActionResult, handleActionError } from "@/lib/action-utils";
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

    const created = await db.projectSboItem.create({
      data: {
        projectId: d.projectId,
        itemName: d.itemName,
        qty: d.qty,
        unit: d.unit,
        clientDoNumber: d.clientDoNumber,
        receivedDate: d.receivedDate,
        condition: d.condition,
        note: d.note,
        createdById: session.user.id,
      },
      select: { id: true },
    });

    revalidatePath(`/projects/${d.projectId}/materials`);
    return { success: true, data: { id: created.id } };
  } catch (error) {
    return handleActionError(error, "sbo", "createSboItemAction");
  }
}

export async function updateSboItemAction(input: {
  projectId: string;
  sboItemId: string;
  condition: string;
  clientDoNumber?: string | null;
  note?: string | null;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = updateSboItemSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data pembaruan item SBO belum valid.",
      };
    }

    const d = parsed.data;
    await requireProjectAccess(session, d.projectId);
    const db = getDb();

    const existing = await db.projectSboItem.findFirst({
      where: { id: d.sboItemId, projectId: d.projectId },
      select: { id: true },
    });
    if (!existing) {
      return { success: false, error: "Item SBO tidak ditemukan." };
    }

    await db.projectSboItem.update({
      where: { id: d.sboItemId },
      data: {
        condition: d.condition,
        clientDoNumber: d.clientDoNumber,
        note: d.note,
      },
    });

    revalidatePath(`/projects/${d.projectId}/materials`);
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

    await db.projectSboItem.deleteMany({
      where: { id: sboItemId, projectId },
    });

    revalidatePath(`/projects/${projectId}/materials`);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "sbo", "deleteSboItemAction");
  }
}
