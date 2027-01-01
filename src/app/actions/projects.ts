"use server";

import { revalidatePath } from "next/cache";
import { type ActionResult, handleActionError } from "@/lib/action-utils";
import { requireAuth, requireProjectAccess, requireRole } from "@/lib/auth";
import { ADMIN_ROLES, MANAGER_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import {
  createProjectSchema,
  deleteProjectSchema,
  removeProjectMemberSchema,
  updateProjectSchema,
  upsertProjectMemberSchema,
} from "@/lib/validators/projects";
import { generateProjectWeeks } from "@/lib/weeks";

export async function createProjectAction(
  input: Record<string, unknown>
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = createProjectSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data proyek belum valid. Periksa kembali isian formulir.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const data = parsed.data;
    const weeks = generateProjectWeeks(data.startDate, data.endDate);
    const uniqueMemberIds = Array.from(new Set(data.memberUserIds));
    const db = getDb();

    const created = await db.$transaction(async (tx) => {
      const project = await tx.project.create({
        data: {
          name: data.name,
          mallName: data.mallName,
          unitCode: data.unitCode,
          location: data.location,
          client: data.client,
          contractor: data.contractor,
          category: data.category,
          projectType: data.projectType,
          workShift: data.workShift,
          startDate: data.startDate,
          endDate: data.endDate,
          targetOpeningDate: data.targetOpeningDate,
          retentionEndDate: data.retentionEndDate,
          status: data.status,
          requireReviewBeforeDone: data.requireReviewBeforeDone,
          requirePhotoPerDeliveryItem: data.requirePhotoPerDeliveryItem,
          requireAfterPhotoToComplete: data.requireAfterPhotoToComplete,
        },
        select: { id: true, name: true },
      });

      if (data.existingItems.length > 0) {
        await tx.projectExistingItem.createMany({
          data: data.existingItems.map((item, idx) => ({
            projectId: project.id,
            itemType: item.itemType,
            value: item.value,
            note: item.note ?? null,
            sortOrder: idx,
          })),
        });
      }

      await tx.projectWeek.createMany({
        data: weeks.map((w) => ({
          projectId: project.id,
          weekNumber: w.weekNumber,
          label: w.label,
          month: w.month,
          startDate: w.startDate,
          endDate: w.endDate,
        })),
      });

      if (uniqueMemberIds.length > 0) {
        await tx.projectMember.createMany({
          data: uniqueMemberIds.map((userId) => ({
            projectId: project.id,
            userId,
            projectRole: "SUPERVISOR",
          })),
          skipDuplicates: true,
        });
      }

      await tx.auditLog.create({
        data: {
          projectId: project.id,
          entityType: "PROJECT",
          entityId: project.id,
          action: "CREATE",
          newValue: {
            name: project.name,
            mallName: data.mallName,
            unitCode: data.unitCode,
            weekCount: weeks.length,
          },
          userId: session.user.id,
        },
      });

      return project;
    });

    revalidatePath("/dashboard");
    return { success: true, data: { id: created.id } };
  } catch (error) {
    return handleActionError(error, "projects", "createProjectAction");
  }
}

export async function updateProjectAction(
  input: Record<string, unknown>
): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = updateProjectSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data pembaruan proyek belum valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const data = parsed.data;
    await requireProjectAccess(session, data.id);

    const db = getDb();
    const existing = await db.project.findUnique({
      where: { id: data.id },
      select: {
        id: true,
        name: true,
        startDate: true,
        endDate: true,
        status: true,
      },
    });

    if (!existing) {
      return { success: false, error: "Proyek tidak ditemukan." };
    }

    const datesChanged =
      existing.startDate.toISOString().slice(0, 10) !==
        data.startDate.toISOString().slice(0, 10) ||
      existing.endDate.toISOString().slice(0, 10) !==
        data.endDate.toISOString().slice(0, 10);

    await db.$transaction(async (tx) => {
      await tx.project.update({
        where: { id: data.id },
        data: {
          name: data.name,
          mallName: data.mallName,
          unitCode: data.unitCode,
          location: data.location,
          client: data.client,
          contractor: data.contractor,
          category: data.category,
          projectType: data.projectType,
          workShift: data.workShift,
          startDate: data.startDate,
          endDate: data.endDate,
          targetOpeningDate: data.targetOpeningDate,
          retentionEndDate: data.retentionEndDate,
          status: data.status,
          requireReviewBeforeDone: data.requireReviewBeforeDone,
          requirePhotoPerDeliveryItem: data.requirePhotoPerDeliveryItem,
          requireAfterPhotoToComplete: data.requireAfterPhotoToComplete,
        },
      });

      await tx.projectExistingItem.deleteMany({
        where: { projectId: data.id },
      });
      if (data.existingItems.length > 0) {
        await tx.projectExistingItem.createMany({
          data: data.existingItems.map((item, idx) => ({
            projectId: data.id,
            itemType: item.itemType,
            value: item.value,
            note: item.note ?? null,
            sortOrder: idx,
          })),
        });
      }

      if (datesChanged) {
        const linkedPlansCount = await tx.taskWeeklyPlan.count({
          where: { week: { projectId: data.id } },
        });
        const linkedLogsCount = await tx.taskProgressLog.count({
          where: { projectId: data.id, weekId: { not: null } },
        });

        if (linkedPlansCount === 0 && linkedLogsCount === 0) {
          const weeks = generateProjectWeeks(data.startDate, data.endDate);
          await tx.projectWeek.deleteMany({
            where: { projectId: data.id },
          });
          await tx.projectWeek.createMany({
            data: weeks.map((w) => ({
              projectId: data.id,
              weekNumber: w.weekNumber,
              label: w.label,
              month: w.month,
              startDate: w.startDate,
              endDate: w.endDate,
            })),
          });
        }
      }

      await tx.auditLog.create({
        data: {
          projectId: data.id,
          entityType: "PROJECT",
          entityId: data.id,
          action: "UPDATE",
          oldValue: {
            name: existing.name,
            status: existing.status,
          },
          newValue: {
            name: data.name,
            status: data.status,
          },
          userId: session.user.id,
        },
      });
    });

    revalidatePath("/dashboard");
    revalidatePath(`/projects/${data.id}`);
    revalidatePath(`/projects/${data.id}/settings`);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "projects", "updateProjectAction");
  }
}

export async function upsertProjectMemberAction(input: {
  projectId: string;
  userId: string;
  projectRole: string;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = upsertProjectMemberSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data anggota proyek tidak valid.",
      };
    }

    await requireProjectAccess(session, parsed.data.projectId);
    const db = getDb();

    const user = await db.user.findUnique({
      where: { id: parsed.data.userId },
      select: { id: true, name: true, isActive: true },
    });

    if (!user || !user.isActive) {
      return {
        success: false,
        error: "Pengguna tidak ditemukan atau sedang nonaktif.",
      };
    }

    await db.$transaction(async (tx) => {
      await tx.projectMember.upsert({
        where: {
          projectId_userId: {
            projectId: parsed.data.projectId,
            userId: parsed.data.userId,
          },
        },
        update: {
          projectRole: parsed.data.projectRole,
        },
        create: {
          projectId: parsed.data.projectId,
          userId: parsed.data.userId,
          projectRole: parsed.data.projectRole,
        },
      });

      await tx.auditLog.create({
        data: {
          projectId: parsed.data.projectId,
          entityType: "PROJECT_MEMBER",
          entityId: parsed.data.userId,
          action: "UPSERT",
          newValue: {
            userId: parsed.data.userId,
            projectRole: parsed.data.projectRole,
          },
          userId: session.user.id,
        },
      });
    });

    revalidatePath(`/projects/${parsed.data.projectId}/settings`);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "projects", "upsertProjectMemberAction");
  }
}

export async function removeProjectMemberAction(input: {
  projectId: string;
  memberId: string;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, MANAGER_ROLES);

    const parsed = removeProjectMemberSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "ID anggota proyek tidak valid." };
    }

    await requireProjectAccess(session, parsed.data.projectId);
    const db = getDb();

    const existing = await db.projectMember.findFirst({
      where: {
        id: parsed.data.memberId,
        projectId: parsed.data.projectId,
      },
      select: { id: true, userId: true },
    });

    if (!existing) {
      return { success: false, error: "Anggota proyek tidak ditemukan." };
    }

    await db.$transaction(async (tx) => {
      await tx.projectMember.delete({
        where: { id: existing.id },
      });

      await tx.auditLog.create({
        data: {
          projectId: parsed.data.projectId,
          entityType: "PROJECT_MEMBER",
          entityId: existing.userId,
          action: "REMOVE",
          userId: session.user.id,
        },
      });
    });

    revalidatePath(`/projects/${parsed.data.projectId}/settings`);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "projects", "removeProjectMemberAction");
  }
}

export async function deleteProjectAction(input: {
  projectId: string;
  confirmName: string;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, ADMIN_ROLES);

    const parsed = deleteProjectSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Konfirmasi nama proyek wajib diisi.",
      };
    }

    const access = await requireProjectAccess(session, parsed.data.projectId);
    if (parsed.data.confirmName !== access.project.name) {
      return {
        success: false,
        error:
          "Nama proyek tidak cocok. Ketik persis nama proyek untuk menghapus.",
      };
    }

    const db = getDb();
    await db.$transaction(async (tx) => {
      await tx.project.delete({
        where: { id: access.project.id },
      });

      await tx.auditLog.create({
        data: {
          projectId: null,
          entityType: "PROJECT",
          entityId: access.project.id,
          action: "DELETE",
          oldValue: { name: access.project.name },
          userId: session.user.id,
        },
      });
    });

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    return handleActionError(error, "projects", "deleteProjectAction");
  }
}
