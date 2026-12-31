"use server";

import { revalidatePath } from "next/cache";
import { type ActionResult, handleActionError } from "@/lib/action-utils";
import { requireAuth, requireProjectAccess, requireRole } from "@/lib/auth";
import { MANAGER_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import {
  createWorkerSchema,
  toggleWorkerStatusSchema,
  updateWorkerSchema,
} from "@/lib/validators/workers";

export async function createWorkerAction(input: {
  projectId: string;
  name: string;
  phone?: string | null;
  specialty: string;
}): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = createWorkerSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data tukang tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    await requireProjectAccess(session, parsed.data.projectId);
    const db = getDb();

    const created = await db.$transaction(async (tx) => {
      const worker = await tx.worker.create({
        data: {
          projectId: parsed.data.projectId,
          name: parsed.data.name,
          phone: parsed.data.phone,
          specialty: parsed.data.specialty,
          isActive: true,
        },
        select: { id: true, name: true, specialty: true },
      });

      await tx.auditLog.create({
        data: {
          projectId: parsed.data.projectId,
          entityType: "WORKER",
          entityId: worker.id,
          action: "CREATE",
          newValue: { name: worker.name, specialty: worker.specialty },
          userId: session.user.id,
        },
      });

      return worker;
    });

    revalidatePath(`/projects/${parsed.data.projectId}/settings`);
    return { success: true, data: { id: created.id } };
  } catch (error) {
    return handleActionError(error, "workers", "createWorkerAction");
  }
}

export async function updateWorkerAction(input: {
  id: string;
  projectId: string;
  name: string;
  phone?: string | null;
  specialty: string;
  isActive: boolean;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = updateWorkerSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data pembaruan tukang tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    await requireProjectAccess(session, parsed.data.projectId);
    const db = getDb();

    const target = await db.worker.findFirst({
      where: { id: parsed.data.id, projectId: parsed.data.projectId },
      select: { id: true, name: true, specialty: true },
    });

    if (!target) {
      return { success: false, error: "Data tukang tidak ditemukan." };
    }

    await db.$transaction(async (tx) => {
      await tx.worker.update({
        where: { id: target.id },
        data: {
          name: parsed.data.name,
          phone: parsed.data.phone,
          specialty: parsed.data.specialty,
          isActive: parsed.data.isActive,
        },
      });

      await tx.auditLog.create({
        data: {
          projectId: parsed.data.projectId,
          entityType: "WORKER",
          entityId: target.id,
          action: "UPDATE",
          oldValue: { name: target.name, specialty: target.specialty },
          newValue: {
            name: parsed.data.name,
            specialty: parsed.data.specialty,
          },
          userId: session.user.id,
        },
      });
    });

    revalidatePath(`/projects/${parsed.data.projectId}/settings`);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "workers", "updateWorkerAction");
  }
}

export async function toggleWorkerStatusAction(input: {
  id: string;
  projectId: string;
  isActive: boolean;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = toggleWorkerStatusSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Input status tukang tidak valid." };
    }

    await requireProjectAccess(session, parsed.data.projectId);
    const db = getDb();

    const target = await db.worker.findFirst({
      where: { id: parsed.data.id, projectId: parsed.data.projectId },
      select: { id: true, isActive: true },
    });

    if (!target) {
      return { success: false, error: "Data tukang tidak ditemukan." };
    }

    await db.$transaction(async (tx) => {
      await tx.worker.update({
        where: { id: target.id },
        data: { isActive: parsed.data.isActive },
      });

      await tx.auditLog.create({
        data: {
          projectId: parsed.data.projectId,
          entityType: "WORKER",
          entityId: target.id,
          action: parsed.data.isActive ? "ACTIVATE" : "DEACTIVATE",
          oldValue: { isActive: target.isActive },
          newValue: { isActive: parsed.data.isActive },
          userId: session.user.id,
        },
      });
    });

    revalidatePath(`/projects/${parsed.data.projectId}/settings`);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "workers", "toggleWorkerStatusAction");
  }
}
