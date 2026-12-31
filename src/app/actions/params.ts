"use server";

import { revalidatePath } from "next/cache";
import { type ActionResult, handleActionError } from "@/lib/action-utils";
import { requireAuth, requireRole } from "@/lib/auth";
import { ADMIN_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import {
  createParamGroupSchema,
  createParamSchema,
  toggleParamStatusSchema,
  updateParamGroupSchema,
  updateParamSchema,
} from "@/lib/validators/params";

function revalidateParamConsumers() {
  revalidatePath("/params");
  revalidatePath("/catalog");
  revalidatePath("/projects/new");
}

export async function createParamGroupAction(input: {
  code: string;
  name: string;
  description?: string | null;
}): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await requireAuth();
    requireRole(session, ADMIN_ROLES);

    const parsed = createParamGroupSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data param group tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const db = getDb();
    const existing = await db.paramGroup.findUnique({
      where: { code: parsed.data.code },
      select: { id: true },
    });
    if (existing) {
      return {
        success: false,
        error: `Kode group "${parsed.data.code}" sudah ada.`,
      };
    }

    const created = await db.$transaction(async (tx) => {
      const group = await tx.paramGroup.create({
        data: {
          code: parsed.data.code,
          name: parsed.data.name,
          description: parsed.data.description,
          isActive: true,
        },
        select: { id: true, code: true, name: true },
      });

      await tx.auditLog.create({
        data: {
          entityType: "PARAM_GROUP",
          entityId: group.id,
          action: "CREATE",
          newValue: { code: group.code, name: group.name },
          userId: session.user.id,
        },
      });

      return group;
    });

    revalidateParamConsumers();
    return { success: true, data: { id: created.id } };
  } catch (error) {
    return handleActionError(error, "params", "createParamGroupAction");
  }
}

export async function updateParamGroupAction(input: {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  isActive: boolean;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, ADMIN_ROLES);

    const parsed = updateParamGroupSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data pembaruan group tidak valid.",
      };
    }

    const db = getDb();
    const existing = await db.paramGroup.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, code: true },
    });
    if (!existing) {
      return { success: false, error: "Param group tidak ditemukan." };
    }

    if (parsed.data.code !== existing.code) {
      const dup = await db.paramGroup.findUnique({
        where: { code: parsed.data.code },
        select: { id: true },
      });
      if (dup) {
        return {
          success: false,
          error: `Kode group "${parsed.data.code}" sudah digunakan.`,
        };
      }
    }

    await db.paramGroup.update({
      where: { id: existing.id },
      data: {
        code: parsed.data.code,
        name: parsed.data.name,
        description: parsed.data.description,
        isActive: parsed.data.isActive,
      },
    });

    revalidateParamConsumers();
    return { success: true };
  } catch (error) {
    return handleActionError(error, "params", "updateParamGroupAction");
  }
}

export async function toggleParamGroupStatusAction(input: {
  id: string;
  isActive: boolean;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, ADMIN_ROLES);

    const parsed = toggleParamStatusSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Input tidak valid." };
    }

    const db = getDb();
    await db.paramGroup.update({
      where: { id: parsed.data.id },
      data: { isActive: parsed.data.isActive },
    });

    revalidateParamConsumers();
    return { success: true };
  } catch (error) {
    return handleActionError(error, "params", "toggleParamGroupStatusAction");
  }
}

export async function createParamAction(input: {
  groupId: string;
  code: string;
  label: string;
  sortOrder: number | string;
}): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await requireAuth();
    requireRole(session, ADMIN_ROLES);

    const parsed = createParamSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data parameter tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const db = getDb();
    const existing = await db.param.findUnique({
      where: {
        groupId_code: {
          groupId: parsed.data.groupId,
          code: parsed.data.code,
        },
      },
      select: { id: true },
    });
    if (existing) {
      return {
        success: false,
        error: `Kode parameter "${parsed.data.code}" sudah ada pada group ini.`,
      };
    }

    const created = await db.$transaction(async (tx) => {
      const param = await tx.param.create({
        data: {
          groupId: parsed.data.groupId,
          code: parsed.data.code,
          label: parsed.data.label,
          sortOrder: parsed.data.sortOrder,
          isActive: true,
        },
        select: { id: true, code: true, label: true },
      });

      await tx.auditLog.create({
        data: {
          entityType: "PARAM",
          entityId: param.id,
          action: "CREATE",
          newValue: { code: param.code, label: param.label },
          userId: session.user.id,
        },
      });

      return param;
    });

    revalidateParamConsumers();
    return { success: true, data: { id: created.id } };
  } catch (error) {
    return handleActionError(error, "params", "createParamAction");
  }
}

export async function updateParamAction(input: {
  id: string;
  groupId: string;
  code: string;
  label: string;
  sortOrder: number | string;
  isActive: boolean;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, ADMIN_ROLES);

    const parsed = updateParamSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Data pembaruan parameter tidak valid." };
    }

    const db = getDb();
    const existing = await db.param.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, code: true, groupId: true },
    });
    if (!existing) {
      return { success: false, error: "Parameter tidak ditemukan." };
    }

    if (parsed.data.code !== existing.code) {
      const dup = await db.param.findUnique({
        where: {
          groupId_code: {
            groupId: parsed.data.groupId,
            code: parsed.data.code,
          },
        },
        select: { id: true },
      });
      if (dup) {
        return {
          success: false,
          error: `Kode parameter "${parsed.data.code}" sudah ada pada group ini.`,
        };
      }
    }

    await db.param.update({
      where: { id: existing.id },
      data: {
        code: parsed.data.code,
        label: parsed.data.label,
        sortOrder: parsed.data.sortOrder,
        isActive: parsed.data.isActive,
      },
    });

    revalidateParamConsumers();
    return { success: true };
  } catch (error) {
    return handleActionError(error, "params", "updateParamAction");
  }
}

export async function toggleParamStatusAction(input: {
  id: string;
  isActive: boolean;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, ADMIN_ROLES);

    const parsed = toggleParamStatusSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Input tidak valid." };
    }

    const db = getDb();
    await db.param.update({
      where: { id: parsed.data.id },
      data: { isActive: parsed.data.isActive },
    });

    revalidateParamConsumers();
    return { success: true };
  } catch (error) {
    return handleActionError(error, "params", "toggleParamStatusAction");
  }
}
