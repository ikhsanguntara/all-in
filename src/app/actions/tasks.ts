"use server";

import { revalidatePath } from "next/cache";
import { type ActionResult, handleActionError } from "@/lib/action-utils";
import { recordAuditLog } from "@/lib/audit";
import { requireAuth, requireProjectAccess, requireRole } from "@/lib/auth";
import { FIELD_ROLES, MANAGER_ROLES } from "@/lib/constants";
import {
  calculateTaskEffectiveWeight,
  canDragTaskToStatus,
  resolveNextTaskStatus,
} from "@/lib/calculations";
import { getDb } from "@/lib/db";
import {
  createTaskSchema,
  importTasksBatchSchema,
  moveKanbanTaskSchema,
  reviewTaskSchema,
  updateTaskProgressSchema,
  updateTaskSchema,
} from "@/lib/validators/tasks";

function revalidateProjectTaskPaths(projectId: string) {
  revalidatePath(`/projects/${projectId}`);
  revalidatePath(`/projects/${projectId}/tasks`);
  revalidatePath(`/projects/${projectId}/tracker`);
  revalidatePath(`/projects/${projectId}/photos`);
}

export async function createTaskAction(
  input: Record<string, unknown>
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = createTaskSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data tugas tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const d = parsed.data;
    await requireProjectAccess(session, d.projectId);
    const db = getDb();

    const created = await db.$transaction(async (tx) => {
      const task = await tx.projectTask.create({
        data: {
          projectId: d.projectId,
          workerId: d.workerId,
          orderNo: d.orderNo,
          categoryCode: d.categoryCode,
          categoryName: d.categoryName,
          categorySortIndex: d.categorySortIndex,
          subCategoryName: d.subCategoryName,
          origin: d.origin,
          supplyBy: d.supplyBy,
          targetArrivalDate: d.targetArrivalDate,
          title: d.title,
          notes: d.notes,
          volume: d.volume,
          unit: d.unit,
          weight: d.weight,
          startDate: d.startDate,
          endDate: d.endDate,
          status: d.status,
        },
        select: { id: true, title: true },
      });

      await tx.auditLog.create({
        data: {
          projectId: d.projectId,
          entityType: "TASK",
          entityId: task.id,
          action: "CREATE",
          newValue: { title: task.title, weight: d.weight },
          userId: session.user.id,
        },
      });

      return task;
    });

    revalidateProjectTaskPaths(d.projectId);
    return { success: true, data: { id: created.id } };
  } catch (error) {
    return handleActionError(error, "tasks", "createTaskAction");
  }
}

export async function updateTaskAction(
  input: Record<string, unknown>
): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = updateTaskSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data pembaruan tugas tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const d = parsed.data;
    await requireProjectAccess(session, d.projectId);
    const db = getDb();

    const existing = await db.projectTask.findFirst({
      where: { id: d.id, projectId: d.projectId },
      select: { id: true, title: true, status: true },
    });

    if (!existing) {
      return { success: false, error: "Tugas tidak ditemukan pada proyek ini." };
    }

    await db.$transaction(async (tx) => {
      await tx.projectTask.update({
        where: { id: existing.id },
        data: {
          workerId: d.workerId,
          orderNo: d.orderNo,
          categoryCode: d.categoryCode,
          categoryName: d.categoryName,
          categorySortIndex: d.categorySortIndex,
          subCategoryName: d.subCategoryName,
          origin: d.origin,
          supplyBy: d.supplyBy,
          targetArrivalDate: d.targetArrivalDate,
          title: d.title,
          notes: d.notes,
          volume: d.volume,
          unit: d.unit,
          weight: d.weight,
          startDate: d.startDate,
          endDate: d.endDate,
          status: d.status,
        },
      });

      await tx.auditLog.create({
        data: {
          projectId: d.projectId,
          entityType: "TASK",
          entityId: existing.id,
          action: "UPDATE",
          oldValue: { title: existing.title, status: existing.status },
          newValue: { title: d.title, status: d.status },
          userId: session.user.id,
        },
      });
    });

    revalidateProjectTaskPaths(d.projectId);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "tasks", "updateTaskAction");
  }
}

export async function deleteTaskAction(input: {
  projectId: string;
  taskId: string;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);
    await requireProjectAccess(session, input.projectId);

    const db = getDb();
    const existing = await db.projectTask.findFirst({
      where: { id: input.taskId, projectId: input.projectId },
      select: { id: true, title: true },
    });

    if (!existing) {
      return { success: false, error: "Tugas tidak ditemukan." };
    }

    await db.$transaction(async (tx) => {
      await tx.projectTask.delete({ where: { id: existing.id } });
      await tx.auditLog.create({
        data: {
          projectId: input.projectId,
          entityType: "TASK",
          entityId: existing.id,
          action: "DELETE",
          oldValue: { title: existing.title },
          userId: session.user.id,
        },
      });
    });

    revalidateProjectTaskPaths(input.projectId);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "tasks", "deleteTaskAction");
  }
}

export async function moveKanbanTaskAction(input: {
  projectId: string;
  taskId: string;
  targetStatus: string;
  kanbanOrder?: number;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, FIELD_ROLES);

    const parsed = moveKanbanTaskSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Input perpindahan Kanban tidak valid." };
    }

    const { projectId, taskId, targetStatus, kanbanOrder } = parsed.data;
    await requireProjectAccess(session, projectId);
    const db = getDb();

    const task = await db.projectTask.findFirst({
      where: { id: taskId, projectId },
      select: { id: true, status: true, progressPct: true },
    });

    if (!task) {
      return { success: false, error: "Tugas tidak ditemukan." };
    }

    if (!canDragTaskToStatus(task.progressPct, targetStatus)) {
      return {
        success: false,
        error:
          "Tugas dengan progres > 0% tidak dapat dipindahkan mundur ke Backlog atau To-Do.",
      };
    }

    await db.$transaction(async (tx) => {
      await tx.projectTask.update({
        where: { id: task.id },
        data: { status: targetStatus, kanbanOrder },
      });

      await tx.auditLog.create({
        data: {
          projectId,
          entityType: "TASK",
          entityId: task.id,
          action: "KANBAN_MOVE",
          oldValue: { status: task.status },
          newValue: { status: targetStatus },
          userId: session.user.id,
        },
      });
    });

    revalidateProjectTaskPaths(projectId);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "tasks", "moveKanbanTaskAction");
  }
}

export async function updateTaskProgressAction(input: {
  projectId: string;
  taskId: string;
  weekId?: string | null;
  progressPct: number | string;
  note?: string | null;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, FIELD_ROLES);

    const parsed = updateTaskProgressSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Input progres tugas tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const { projectId, taskId, weekId, progressPct, note } = parsed.data;
    await requireProjectAccess(session, projectId);
    const db = getDb();

    const [project, task] = await Promise.all([
      db.project.findUniqueOrThrow({
        where: { id: projectId },
        select: {
          requireReviewBeforeDone: true,
          requireAfterPhotoToComplete: true,
        },
      }),
      db.projectTask.findFirst({
        where: { id: taskId, projectId },
        select: {
          id: true,
          status: true,
          progressPct: true,
          weight: true,
        },
      }),
    ]);

    if (!task) {
      return { success: false, error: "Tugas tidak ditemukan pada proyek ini." };
    }

    if (progressPct === 100 && project.requireAfterPhotoToComplete) {
      const afterPhoto = await db.attachment.findFirst({
        where: {
          projectId,
          entityType: "TASK_PROGRESS",
          entityId: task.id,
          stage: "AFTER",
        },
        select: { id: true },
      });
      if (!afterPhoto) {
        return {
          success: false,
          error:
            "Wajib unggah minimal 1 foto AFTER sebelum menandai progres 100%.",
        };
      }
    }

    const nextStatus = resolveNextTaskStatus({
      currentStatus: task.status,
      nextProgressPct: progressPct,
      requireReviewBeforeDone: project.requireReviewBeforeDone,
    });

    const deltaPct = progressPct - task.progressPct;
    const actualWeightDelta =
      task.weight !== null
        ? calculateTaskEffectiveWeight(Number(task.weight), deltaPct)
        : null;

    await db.$transaction(async (tx) => {
      await tx.projectTask.update({
        where: { id: task.id },
        data: {
          progressPct,
          status: nextStatus,
        },
      });

      await tx.taskProgressLog.create({
        data: {
          projectId,
          taskId: task.id,
          weekId,
          progressPct,
          actualWeight: actualWeightDelta,
          note,
          updatedById: session.user.id,
        },
      });

      await tx.auditLog.create({
        data: {
          projectId,
          entityType: "TASK",
          entityId: task.id,
          action: "PROGRESS_UPDATE",
          oldValue: { progressPct: task.progressPct, status: task.status },
          newValue: { progressPct, status: nextStatus, note },
          userId: session.user.id,
        },
      });
    });

    revalidateProjectTaskPaths(projectId);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "tasks", "updateTaskProgressAction");
  }
}

export async function reviewTaskAction(input: {
  projectId: string;
  taskId: string;
  decision: "APPROVE" | "REVISE";
  note?: string | null;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = reviewTaskSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Input review tidak valid." };
    }

    const { projectId, taskId, decision, note } = parsed.data;
    await requireProjectAccess(session, projectId);
    const db = getDb();

    const task = await db.projectTask.findFirst({
      where: { id: taskId, projectId },
      select: { id: true, status: true, progressPct: true },
    });

    if (!task) {
      return { success: false, error: "Tugas tidak ditemukan." };
    }

    const nextStatus = decision === "APPROVE" ? "DONE" : "IN_PROGRESS";
    const nextPct = decision === "APPROVE" ? 100 : Math.min(task.progressPct, 90);

    await db.$transaction(async (tx) => {
      await tx.projectTask.update({
        where: { id: task.id },
        data: {
          status: nextStatus,
          progressPct: nextPct,
        },
      });

      await tx.auditLog.create({
        data: {
          projectId,
          entityType: "TASK",
          entityId: task.id,
          action: decision === "APPROVE" ? "REVIEW_APPROVE" : "REVIEW_REVISE",
          oldValue: { status: task.status, progressPct: task.progressPct },
          newValue: { status: nextStatus, progressPct: nextPct, note },
          userId: session.user.id,
        },
      });
    });

    revalidateProjectTaskPaths(projectId);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "tasks", "reviewTaskAction");
  }
}

export async function importTasksBatchAction(
  input: Record<string, unknown>
): Promise<ActionResult<{ importedCount: number }>> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = importTasksBatchSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data import BOQ tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const { projectId, tasks } = parsed.data;
    await requireProjectAccess(session, projectId);
    const db = getDb();

    await db.$transaction(async (tx) => {
      await tx.projectTask.createMany({
        data: tasks.map((t, index) => ({
          projectId,
          orderNo: t.orderNo || index + 1,
          categoryCode: t.categoryCode,
          categoryName: t.categoryName,
          categorySortIndex: t.categorySortIndex,
          subCategoryName: t.subCategoryName,
          origin: t.origin,
          supplyBy: t.supplyBy,
          targetArrivalDate: t.targetArrivalDate,
          title: t.title,
          notes: t.notes,
          volume: t.volume,
          unit: t.unit,
          weight: t.weight,
          startDate: t.startDate,
          endDate: t.endDate,
          status: t.status,
        })),
      });

      await tx.auditLog.create({
        data: {
          projectId,
          entityType: "TASK_IMPORT",
          entityId: projectId,
          action: "IMPORT_BATCH",
          newValue: { count: tasks.length },
          userId: session.user.id,
        },
      });
    });

    revalidateProjectTaskPaths(projectId);
    return { success: true, data: { importedCount: tasks.length } };
  } catch (error) {
    return handleActionError(error, "tasks", "importTasksBatchAction");
  }
}

export async function toggleAttachmentClientVisibleAction(input: {
  projectId: string;
  attachmentId: string;
  isClientVisible: boolean;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);
    await requireProjectAccess(session, input.projectId);

    const db = getDb();
    const updated = await db.$transaction(async (tx) => {
      const res = await tx.attachment.updateMany({
        where: { id: input.attachmentId, projectId: input.projectId },
        data: { isClientVisible: input.isClientVisible },
      });

      if (res.count > 0) {
        await recordAuditLog(tx, {
          projectId: input.projectId,
          entityType: "ATTACHMENT",
          entityId: input.attachmentId,
          action: "UPDATE",
          newValue: { isClientVisible: input.isClientVisible },
          userId: session.user.id,
        });
      }

      return res;
    });

    if (updated.count === 0) {
      return { success: false, error: "Foto tidak ditemukan pada proyek ini." };
    }

    revalidatePath(`/projects/${input.projectId}/photos`);
    return { success: true };
  } catch (error) {
    return handleActionError(
      error,
      "tasks",
      "toggleAttachmentClientVisibleAction"
    );
  }
}
