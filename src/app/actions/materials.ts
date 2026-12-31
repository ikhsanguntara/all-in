"use server";

import { revalidatePath } from "next/cache";
import { type ActionResult, handleActionError } from "@/lib/action-utils";
import { requireAuth, requireRole } from "@/lib/auth";
import { WAREHOUSE_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import {
  createMaterialSchema,
  toggleMaterialStatusSchema,
  updateMaterialSchema,
} from "@/lib/validators/materials";

export async function createMaterialAction(input: {
  sku: string;
  name: string;
  unit: string;
  minStock: number | string;
}): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await requireAuth();
    requireRole(session, WAREHOUSE_ROLES);

    const parsed = createMaterialSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data material tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const db = getDb();
    const existing = await db.material.findUnique({
      where: { sku: parsed.data.sku },
      select: { id: true },
    });

    if (existing) {
      return {
        success: false,
        error: `SKU "${parsed.data.sku}" sudah terdaftar.`,
        fieldErrors: { sku: ["SKU sudah digunakan"] },
      };
    }

    const created = await db.$transaction(async (tx) => {
      const material = await tx.material.create({
        data: {
          sku: parsed.data.sku,
          name: parsed.data.name,
          unit: parsed.data.unit,
          minStock: parsed.data.minStock,
          centralStockQty: 0,
          isActive: true,
        },
        select: { id: true, sku: true, name: true },
      });

      await tx.auditLog.create({
        data: {
          entityType: "MATERIAL",
          entityId: material.id,
          action: "CREATE",
          newValue: {
            sku: material.sku,
            name: material.name,
            unit: parsed.data.unit,
            minStock: parsed.data.minStock,
          },
          userId: session.user.id,
        },
      });

      return material;
    });

    revalidatePath("/catalog");
    return { success: true, data: { id: created.id } };
  } catch (error) {
    return handleActionError(error, "materials", "createMaterialAction");
  }
}

export async function updateMaterialAction(input: {
  id: string;
  sku: string;
  name: string;
  unit: string;
  minStock: number | string;
  isActive: boolean;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, WAREHOUSE_ROLES);

    const parsed = updateMaterialSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data pembaruan material tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const db = getDb();
    const target = await db.material.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, sku: true, name: true },
    });

    if (!target) {
      return { success: false, error: "Material tidak ditemukan." };
    }

    if (parsed.data.sku !== target.sku) {
      const duplicate = await db.material.findUnique({
        where: { sku: parsed.data.sku },
        select: { id: true },
      });
      if (duplicate) {
        return {
          success: false,
          error: `SKU "${parsed.data.sku}" sudah digunakan material lain.`,
        };
      }
    }

    await db.$transaction(async (tx) => {
      await tx.material.update({
        where: { id: target.id },
        data: {
          sku: parsed.data.sku,
          name: parsed.data.name,
          unit: parsed.data.unit,
          minStock: parsed.data.minStock,
          isActive: parsed.data.isActive,
        },
      });

      await tx.auditLog.create({
        data: {
          entityType: "MATERIAL",
          entityId: target.id,
          action: "UPDATE",
          oldValue: { sku: target.sku, name: target.name },
          newValue: { sku: parsed.data.sku, name: parsed.data.name },
          userId: session.user.id,
        },
      });
    });

    revalidatePath("/catalog");
    return { success: true };
  } catch (error) {
    return handleActionError(error, "materials", "updateMaterialAction");
  }
}

export async function toggleMaterialStatusAction(input: {
  id: string;
  isActive: boolean;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, WAREHOUSE_ROLES);

    const parsed = toggleMaterialStatusSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Input status material tidak valid." };
    }

    const db = getDb();
    const target = await db.material.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, isActive: true },
    });

    if (!target) {
      return { success: false, error: "Material tidak ditemukan." };
    }

    await db.$transaction(async (tx) => {
      await tx.material.update({
        where: { id: target.id },
        data: { isActive: parsed.data.isActive },
      });

      await tx.auditLog.create({
        data: {
          entityType: "MATERIAL",
          entityId: target.id,
          action: parsed.data.isActive ? "ACTIVATE" : "DEACTIVATE",
          oldValue: { isActive: target.isActive },
          newValue: { isActive: parsed.data.isActive },
          userId: session.user.id,
        },
      });
    });

    revalidatePath("/catalog");
    return { success: true };
  } catch (error) {
    return handleActionError(error, "materials", "toggleMaterialStatusAction");
  }
}
