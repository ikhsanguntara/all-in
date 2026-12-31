"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { type ActionResult, handleActionError } from "@/lib/action-utils";
import { requireAuth, requireRole } from "@/lib/auth";
import { ADMIN_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";

const defaultPasswordSchema = z.object({
  defaultUserPassword: z
    .string()
    .trim()
    .min(8, "Password default minimal 8 karakter")
    .max(100, "Password default maksimal 100 karakter"),
});

export async function updateDefaultPasswordSettingAction(input: {
  defaultUserPassword: string;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, ADMIN_ROLES);

    const parsed = defaultPasswordSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ?? "Password default tidak valid.",
      };
    }

    const db = getDb();
    await db.$transaction(async (tx) => {
      await tx.appSetting.upsert({
        where: { key: "DEFAULT_USER_PASSWORD" },
        update: { value: parsed.data.defaultUserPassword },
        create: {
          key: "DEFAULT_USER_PASSWORD",
          value: parsed.data.defaultUserPassword,
        },
      });

      await tx.auditLog.create({
        data: {
          entityType: "APP_SETTING",
          entityId: "DEFAULT_USER_PASSWORD",
          action: "UPDATE",
          userId: session.user.id,
        },
      });
    });

    revalidatePath("/settings");
    revalidatePath("/users");
    return { success: true };
  } catch (error) {
    return handleActionError(
      error,
      "settings",
      "updateDefaultPasswordSettingAction"
    );
  }
}
