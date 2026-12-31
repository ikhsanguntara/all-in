"use server";

import { revalidatePath } from "next/cache";
import { type ActionResult, handleActionError } from "@/lib/action-utils";
import { requireAuth, requireProjectAccess, requireRole } from "@/lib/auth";
import { FIELD_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import {
  createShiftLogSchema,
  upsertPermitSchema,
} from "@/lib/validators/tasks";

export async function upsertPermitAction(
  input: Record<string, unknown>
): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, FIELD_ROLES);

    const parsed = upsertPermitSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data izin mall tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const d = parsed.data;
    await requireProjectAccess(session, d.projectId);
    const db = getDb();

    await db.$transaction(async (tx) => {
      if (d.id) {
        const existing = await tx.projectPermit.findFirst({
          where: { id: d.id, projectId: d.projectId },
          select: { id: true },
        });
        if (!existing) {
          throw new Error("IZIN_TIDAK_DITEMUKAN");
        }
        await tx.projectPermit.update({
          where: { id: existing.id },
          data: {
            type: d.type,
            title: d.title,
            status: d.status,
            validUntil: d.validUntil,
            notes: d.notes,
          },
        });
      } else {
        await tx.projectPermit.create({
          data: {
            projectId: d.projectId,
            type: d.type,
            title: d.title,
            status: d.status,
            validUntil: d.validUntil,
            notes: d.notes,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          projectId: d.projectId,
          entityType: "PERMIT",
          entityId: d.id ?? d.projectId,
          action: d.id ? "UPDATE" : "CREATE",
          newValue: { type: d.type, title: d.title, status: d.status },
          userId: session.user.id,
        },
      });
    });

    revalidatePath(`/projects/${d.projectId}`);
    return { success: true };
  } catch (error) {
    if (error instanceof Error && error.message === "IZIN_TIDAK_DITEMUKAN") {
      return { success: false, error: "Data izin tidak ditemukan." };
    }
    return handleActionError(error, "permits", "upsertPermitAction");
  }
}

export async function createShiftLogAction(
  input: Record<string, unknown>
): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, FIELD_ROLES);

    const parsed = createShiftLogSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data rekap shift tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const d = parsed.data;
    await requireProjectAccess(session, d.projectId);
    const db = getDb();

    await db.$transaction(async (tx) => {
      const log = await tx.dailyShiftLog.create({
        data: {
          projectId: d.projectId,
          shiftDate: d.shiftDate,
          shiftType: d.shiftType,
          manpowerCount: d.manpowerCount,
          summary: d.summary,
          blockers: d.blockers,
          createdById: session.user.id,
        },
        select: { id: true },
      });

      await tx.auditLog.create({
        data: {
          projectId: d.projectId,
          entityType: "SHIFT_LOG",
          entityId: log.id,
          action: "CREATE",
          newValue: {
            shiftDate: d.shiftDate.toISOString().slice(0, 10),
            manpowerCount: d.manpowerCount,
          },
          userId: session.user.id,
        },
      });
    });

    revalidatePath(`/projects/${d.projectId}/tracker`);
    revalidatePath(`/projects/${d.projectId}`);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "permits", "createShiftLogAction");
  }
}
