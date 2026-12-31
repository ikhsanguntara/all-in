"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import {
  AuthError,
  requireAuth,
  requireRole,
  revokeAllUserSessions,
} from "@/lib/auth";
import { ADMIN_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import {
  createUserSchema,
  resetUserPasswordSchema,
  toggleUserStatusSchema,
  updateUserSchema,
} from "@/lib/validators/users";

export interface ActionResult<T = never> {
  success: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  data?: T;
}

function handleActionError<T = never>(
  error: unknown,
  context: string
): ActionResult<T> {
  if (error instanceof AuthError) {
    return { success: false, error: error.message };
  }
  console.error(`[users] ${context}:`, error);
  return {
    success: false,
    error: "Terjadi gangguan pada server. Silakan coba lagi.",
  };
}

export async function createUserAction(input: {
  name: string;
  email: string;
  password: string;
  role: string;
  isActive?: boolean;
}): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await requireAuth();
    requireRole(session, ADMIN_ROLES);

    const parsed = createUserSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data pengguna tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const db = getDb();
    const existing = await db.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true },
    });

    if (existing) {
      return {
        success: false,
        error: "Email sudah terdaftar. Gunakan email lain.",
        fieldErrors: { email: ["Email sudah digunakan"] },
      };
    }

    let rawPassword = parsed.data.password;
    if (!rawPassword) {
      const defaultSetting = await db.appSetting.findUnique({
        where: { key: "DEFAULT_USER_PASSWORD" },
        select: { value: true },
      });
      if (!defaultSetting || defaultSetting.value.length < 8) {
        return {
          success: false,
          error:
            "Password default belum diatur di Settings. Silakan isi password manual atau atur di menu Settings.",
        };
      }
      rawPassword = defaultSetting.value;
    }

    const passwordHash = await bcrypt.hash(rawPassword, 12);

    const created = await db.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: parsed.data.name,
          email: parsed.data.email,
          passwordHash,
          role: parsed.data.role,
          isActive: parsed.data.isActive,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
        },
      });

      await tx.auditLog.create({
        data: {
          entityType: "USER",
          entityId: user.id,
          action: "CREATE",
          newValue: {
            name: user.name,
            email: user.email,
            role: user.role,
            isActive: user.isActive,
          },
          userId: session.user.id,
        },
      });

      return user;
    });

    revalidatePath("/users");
    return { success: true, data: { id: created.id } };
  } catch (error) {
    return handleActionError(error, "createUserAction");
  }
}

export async function updateUserAction(input: {
  id: string;
  name: string;
  role: string;
  isActive: boolean;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, ADMIN_ROLES);

    const parsed = updateUserSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data pembaruan pengguna tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const db = getDb();
    const target = await db.user.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, name: true, role: true, isActive: true },
    });

    if (!target) {
      return { success: false, error: "Pengguna tidak ditemukan." };
    }

    if (
      target.id === session.user.id &&
      (!parsed.data.isActive || !ADMIN_ROLES.includes(parsed.data.role))
    ) {
      return {
        success: false,
        error: "Anda tidak dapat menonaktifkan atau menurunkan role akun sendiri.",
      };
    }

    await db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: target.id },
        data: {
          name: parsed.data.name,
          role: parsed.data.role,
          isActive: parsed.data.isActive,
        },
      });

      await tx.auditLog.create({
        data: {
          entityType: "USER",
          entityId: target.id,
          action: "UPDATE",
          oldValue: {
            name: target.name,
            role: target.role,
            isActive: target.isActive,
          },
          newValue: {
            name: parsed.data.name,
            role: parsed.data.role,
            isActive: parsed.data.isActive,
          },
          userId: session.user.id,
        },
      });
    });

    if (!parsed.data.isActive || parsed.data.role !== target.role) {
      await revokeAllUserSessions(target.id);
    }

    revalidatePath("/users");
    return { success: true };
  } catch (error) {
    return handleActionError(error, "updateUserAction");
  }
}

export async function toggleUserStatusAction(input: {
  id: string;
  isActive: boolean;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, ADMIN_ROLES);

    const parsed = toggleUserStatusSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Input status pengguna tidak valid." };
    }

    if (parsed.data.id === session.user.id && !parsed.data.isActive) {
      return {
        success: false,
        error: "Anda tidak dapat menonaktifkan akun Anda sendiri.",
      };
    }

    const db = getDb();
    const target = await db.user.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, isActive: true },
    });

    if (!target) {
      return { success: false, error: "Pengguna tidak ditemukan." };
    }

    await db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: target.id },
        data: { isActive: parsed.data.isActive },
      });

      await tx.auditLog.create({
        data: {
          entityType: "USER",
          entityId: target.id,
          action: parsed.data.isActive ? "ACTIVATE" : "DEACTIVATE",
          oldValue: { isActive: target.isActive },
          newValue: { isActive: parsed.data.isActive },
          userId: session.user.id,
        },
      });
    });

    if (!parsed.data.isActive) {
      await revokeAllUserSessions(target.id);
    }

    revalidatePath("/users");
    return { success: true };
  } catch (error) {
    return handleActionError(error, "toggleUserStatusAction");
  }
}

export async function resetUserPasswordAction(input: {
  id: string;
  newPassword: string;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, ADMIN_ROLES);

    const parsed = resetUserPasswordSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Password baru tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const db = getDb();
    const target = await db.user.findUnique({
      where: { id: parsed.data.id },
      select: { id: true },
    });

    if (!target) {
      return { success: false, error: "Pengguna tidak ditemukan." };
    }

    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);

    await db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: target.id },
        data: { passwordHash },
      });

      await tx.auditLog.create({
        data: {
          entityType: "USER",
          entityId: target.id,
          action: "RESET_PASSWORD",
          userId: session.user.id,
        },
      });
    });

    await revokeAllUserSessions(target.id);

    revalidatePath("/users");
    return { success: true };
  } catch (error) {
    return handleActionError(error, "resetUserPasswordAction");
  }
}
