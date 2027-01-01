"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import type { z } from "zod";
import { type ActionResult, handleActionError } from "@/lib/action-utils";
import { requireAuth, requireProjectAccess, requireRole } from "@/lib/auth";
import {
  DELIVERY_SCHEDULE_ROLES,
  FIELD_ROLES,
  MANAGER_ROLES,
  USER_ROLES,
  WAREHOUSE_ROLES,
  WAREHOUSE_STAFF_ROLES,
} from "@/lib/constants";
import { getDb } from "@/lib/db";
import { formatDeliveryCode } from "@/lib/formatters";
import {
  adjustCentralStockSchema,
  adjustProjectStockSchema,
  createDeliverySchema,
  createFollowUpDeliverySchema,
  deliveryActionIdSchema,
  issueSuratJalanSchema,
  receiveDeliverySchema,
  returnInventoryToolSchema,
  shipDeliverySchema,
  updateDeliverySchema,
} from "@/lib/validators/deliveries";

export async function adjustCentralStockAction(input: {
  materialId: string;
  type: string;
  qty: number | string;
  referenceNote: string;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, WAREHOUSE_ROLES);

    const parsed = adjustCentralStockSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Input mutasi stok pusat tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const { materialId, type, qty, referenceNote } = parsed.data;
    const db = getDb();

    await db.$transaction(async (tx) => {
      let stockAfter = 0;

      if (type === "OUT") {
        const affected = await tx.$executeRaw`
          UPDATE materials
          SET central_stock_qty = central_stock_qty - ${qty}::decimal,
              updated_at = NOW()
          WHERE id = ${materialId}
            AND central_stock_qty >= ${qty}::decimal
        `;
        if (affected === 0) {
          throw new Error("STOK_TIDAK_CUKUP");
        }
        const updated = await tx.material.findUniqueOrThrow({
          where: { id: materialId },
          select: { centralStockQty: true },
        });
        stockAfter = Number(updated.centralStockQty);
      } else if (type === "IN") {
        const updated = await tx.material.update({
          where: { id: materialId },
          data: { centralStockQty: { increment: qty } },
          select: { centralStockQty: true },
        });
        stockAfter = Number(updated.centralStockQty);
      } else {
        const updated = await tx.material.update({
          where: { id: materialId },
          data: { centralStockQty: qty },
          select: { centralStockQty: true },
        });
        stockAfter = Number(updated.centralStockQty);
      }

      await tx.stockMovement.create({
        data: {
          projectId: null,
          materialId,
          scope: "CENTRAL",
          type,
          qty,
          stockAfter,
          referenceNote,
          createdById: session.user.id,
        },
      });

      await tx.auditLog.create({
        data: {
          entityType: "MATERIAL_STOCK",
          entityId: materialId,
          action: `CENTRAL_${type}`,
          newValue: { qty, stockAfter, referenceNote },
          userId: session.user.id,
        },
      });
    });

    revalidatePath("/catalog");
    return { success: true };
  } catch (error) {
    if (error instanceof Error && error.message === "STOK_TIDAK_CUKUP") {
      return {
        success: false,
        error: "Stok gudang pusat tidak mencukupi untuk pengeluaran ini.",
      };
    }
    return handleActionError(error, "deliveries", "adjustCentralStockAction");
  }
}

export async function adjustProjectStockAction(input: {
  projectId: string;
  materialId: string;
  type: string;
  qty: number | string;
  referenceNote: string;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, USER_ROLES);

    const parsed = adjustProjectStockSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Input mutasi stok proyek tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const { projectId, materialId, type, qty, referenceNote } = parsed.data;
    await requireProjectAccess(session, projectId);
    const db = getDb();

    await db.$transaction(async (tx) => {
      await tx.projectMaterial.upsert({
        where: { projectId_materialId: { projectId, materialId } },
        update: {},
        create: { projectId, materialId, siteStockQty: 0, minStock: 0 },
      });

      let stockAfter = 0;

      if (type === "OUT") {
        const affected = await tx.$executeRaw`
          UPDATE project_materials
          SET site_stock_qty = site_stock_qty - ${qty}::decimal,
              updated_at = NOW()
          WHERE project_id = ${projectId}
            AND material_id = ${materialId}
            AND site_stock_qty >= ${qty}::decimal
        `;
        if (affected === 0) {
          throw new Error("STOK_PROYEK_TIDAK_CUKUP");
        }
        const updated = await tx.projectMaterial.findUniqueOrThrow({
          where: { projectId_materialId: { projectId, materialId } },
          select: { siteStockQty: true },
        });
        stockAfter = Number(updated.siteStockQty);
      } else if (type === "IN") {
        const updated = await tx.projectMaterial.update({
          where: { projectId_materialId: { projectId, materialId } },
          data: { siteStockQty: { increment: qty } },
          select: { siteStockQty: true },
        });
        stockAfter = Number(updated.siteStockQty);
      } else {
        const updated = await tx.projectMaterial.update({
          where: { projectId_materialId: { projectId, materialId } },
          data: { siteStockQty: qty },
          select: { siteStockQty: true },
        });
        stockAfter = Number(updated.siteStockQty);
      }

      await tx.stockMovement.create({
        data: {
          projectId,
          materialId,
          scope: "PROJECT_SITE",
          type,
          qty,
          stockAfter,
          referenceNote,
          createdById: session.user.id,
        },
      });
    });

    revalidatePath(`/projects/${projectId}/materials`);
    return { success: true };
  } catch (error) {
    if (error instanceof Error && error.message === "STOK_PROYEK_TIDAK_CUKUP") {
      return {
        success: false,
        error: "Stok material di lokasi proyek tidak mencukupi.",
      };
    }
    return handleActionError(error, "deliveries", "adjustProjectStockAction");
  }
}

type DeliveryInputItem = z.infer<typeof createDeliverySchema>["items"][number];

async function resolveDeliveryItems(
  tx: Prisma.TransactionClient,
  projectId: string,
  items: DeliveryInputItem[]
) {
  const materialIds = items
    .filter((i) => i.sourceType === "MATERIAL" && i.materialId)
    .map((i) => i.materialId as string);
  const workshopIds = items
    .filter((i) => i.sourceType === "WORKSHOP" && i.workshopItemId)
    .map((i) => i.workshopItemId as string);
  const inventoryIds = items
    .filter((i) => i.sourceType === "INVENTORY" && i.inventoryItemId)
    .map((i) => i.inventoryItemId as string);

  const [materials, workshopItems, inventoryItems] = await Promise.all([
    materialIds.length > 0
      ? tx.material.findMany({
          where: { id: { in: materialIds }, isActive: true },
          select: { id: true, sku: true, name: true, unit: true },
        })
      : [],
    workshopIds.length > 0
      ? tx.workshopItem.findMany({
          where: { id: { in: workshopIds }, projectId },
          select: { id: true, code: true, name: true, unit: true },
        })
      : [],
    inventoryIds.length > 0
      ? tx.inventoryItem.findMany({
          where: { id: { in: inventoryIds }, isActive: true },
          select: { id: true, code: true, name: true, unit: true },
        })
      : [],
  ]);

  const matMap = new Map(materials.map((m) => [m.id, m]));
  const wsMap = new Map(workshopItems.map((w) => [w.id, w]));
  const invMap = new Map(inventoryItems.map((inv) => [inv.id, inv]));

  return items.map((item) => {
    if (item.sourceType === "MATERIAL") {
      const mat = item.materialId ? matMap.get(item.materialId) : null;
      if (!mat) {
        throw new Error("MATERIAL_TIDAK_VALID");
      }
      return {
        sourceType: "MATERIAL" as const,
        materialId: mat.id,
        workshopItemId: null,
        inventoryItemId: null,
        itemCode: mat.sku,
        itemName: mat.name,
        itemUnit: mat.unit,
        supplyBy: item.supplyBy,
        qty: item.qty,
        note: item.note,
      };
    }
    if (item.sourceType === "WORKSHOP") {
      const ws = item.workshopItemId ? wsMap.get(item.workshopItemId) : null;
      if (!ws) {
        throw new Error("WORKSHOP_TIDAK_VALID");
      }
      return {
        sourceType: "WORKSHOP" as const,
        materialId: null,
        workshopItemId: ws.id,
        inventoryItemId: null,
        itemCode: ws.code,
        itemName: ws.name,
        itemUnit: ws.unit,
        supplyBy: item.supplyBy,
        qty: item.qty,
        note: item.note,
      };
    }
    if (item.sourceType === "INVENTORY") {
      const inv = item.inventoryItemId
        ? invMap.get(item.inventoryItemId)
        : null;
      if (!inv) {
        throw new Error("INVENTORY_TIDAK_VALID");
      }
      return {
        sourceType: "INVENTORY" as const,
        materialId: null,
        workshopItemId: null,
        inventoryItemId: inv.id,
        itemCode: inv.code,
        itemName: inv.name,
        itemUnit: inv.unit,
        supplyBy: item.supplyBy,
        qty: item.qty,
        note: item.note,
      };
    }
    return {
      sourceType: "CUSTOM" as const,
      materialId: null,
      workshopItemId: null,
      inventoryItemId: null,
      itemCode: item.itemCode ?? "MANUAL",
      itemName: item.itemName ?? "",
      itemUnit: item.itemUnit ?? "pcs",
      supplyBy: item.supplyBy,
      qty: item.qty,
      note: item.note,
    };
  });
}

export async function createDeliveryAction(
  input: Record<string, unknown>
): Promise<ActionResult<{ id: string; deliveryCode: string }>> {
  try {
    const session = await requireAuth();
    requireRole(session, DELIVERY_SCHEDULE_ROLES);

    const parsed = createDeliverySchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data surat jalan tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const data = parsed.data;
    await requireProjectAccess(session, data.projectId);
    const db = getDb();

    const now = new Date();
    const ymPrefix = `SJ-AI-${now.getFullYear()}${String(
      now.getMonth() + 1
    ).padStart(2, "0")}-`;

    const created = await db.$transaction(
      async (tx) => {
        const resolvedItems = await resolveDeliveryItems(
          tx,
          data.projectId,
          data.items
        );

        const lastDelivery = await tx.delivery.findFirst({
          where: { deliveryCode: { startsWith: ymPrefix } },
          orderBy: { deliveryCode: "desc" },
          select: { deliveryCode: true },
        });

        const nextSeq = lastDelivery
          ? Number.parseInt(lastDelivery.deliveryCode.slice(-4), 10) + 1
          : 1;
        const deliveryCode = formatDeliveryCode(now, nextSeq);

        const delivery = await tx.delivery.create({
          data: {
            deliveryCode,
            projectId: data.projectId,
            status: "REQUESTED",
            scheduledDate: data.scheduledDate,
            loadingSlot: data.loadingSlot,
            driverName: data.driverName,
            vehiclePlate: data.vehiclePlate,
            gatePassStatus: data.gatePassStatus,
            notes: data.notes,
            createdById: session.user.id,
            items: {
              create: resolvedItems,
            },
          },
          select: { id: true, deliveryCode: true },
        });

        await tx.auditLog.create({
          data: {
            projectId: data.projectId,
            entityType: "DELIVERY",
            entityId: delivery.id,
            action: "CREATE",
            newValue: {
              deliveryCode: delivery.deliveryCode,
              itemCount: resolvedItems.length,
            },
            userId: session.user.id,
          },
        });

        return delivery;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    revalidatePath(`/projects/${data.projectId}/materials`);
    return { success: true, data: created };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "MATERIAL_TIDAK_VALID") {
        return { success: false, error: "Material katalog tidak ditemukan atau nonaktif." };
      }
      if (error.message === "WORKSHOP_TIDAK_VALID") {
        return { success: false, error: "Item workshop tidak ditemukan pada proyek ini." };
      }
      if (error.message === "INVENTORY_TIDAK_VALID") {
        return { success: false, error: "Alat kerja inventaris tidak ditemukan atau nonaktif." };
      }
    }
    return handleActionError(error, "deliveries", "createDeliveryAction");
  }
}

export async function updateDeliveryAction(
  input: Record<string, unknown>
): Promise<ActionResult<{ id: string; deliveryCode: string }>> {
  try {
    const session = await requireAuth();
    requireRole(session, DELIVERY_SCHEDULE_ROLES);

    const parsed = updateDeliverySchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data pembaruan jadwal pengiriman tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const data = parsed.data;
    await requireProjectAccess(session, data.projectId);
    const db = getDb();

    const updated = await db.$transaction(
      async (tx) => {
        const existing = await tx.delivery.findFirst({
          where: { id: data.deliveryId, projectId: data.projectId },
          select: { id: true, deliveryCode: true, status: true },
        });
        if (!existing) {
          throw new Error("DELIVERY_NOT_FOUND");
        }
        if (
          existing.status !== "REQUESTED" &&
          existing.status !== "READY"
        ) {
          throw new Error("DELIVERY_LOCKED");
        }

        const resolvedItems = await resolveDeliveryItems(
          tx,
          data.projectId,
          data.items
        );

        await tx.deliveryItem.deleteMany({
          where: { deliveryId: existing.id },
        });

        const delivery = await tx.delivery.update({
          where: { id: existing.id },
          data: {
            scheduledDate: data.scheduledDate,
            loadingSlot: data.loadingSlot,
            gatePassStatus: data.gatePassStatus,
            notes: data.notes,
            items: {
              create: resolvedItems,
            },
          },
          select: { id: true, deliveryCode: true },
        });

        await tx.auditLog.create({
          data: {
            projectId: data.projectId,
            entityType: "DELIVERY",
            entityId: delivery.id,
            action: "UPDATE",
            newValue: {
              deliveryCode: delivery.deliveryCode,
              itemCount: resolvedItems.length,
            },
            userId: session.user.id,
          },
        });

        return delivery;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    revalidatePath(`/projects/${data.projectId}/materials`);
    return { success: true, data: updated };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "DELIVERY_NOT_FOUND") {
        return { success: false, error: "Jadwal pengiriman tidak ditemukan." };
      }
      if (error.message === "DELIVERY_LOCKED") {
        return {
          success: false,
          error:
            "Jadwal yang sudah berstatus Terkirim, Diterima, atau Dibatalkan tidak dapat diedit.",
        };
      }
      if (error.message === "MATERIAL_TIDAK_VALID") {
        return { success: false, error: "Material katalog tidak ditemukan atau nonaktif." };
      }
      if (error.message === "WORKSHOP_TIDAK_VALID") {
        return { success: false, error: "Item workshop tidak ditemukan pada proyek ini." };
      }
      if (error.message === "INVENTORY_TIDAK_VALID") {
        return { success: false, error: "Alat kerja inventaris tidak ditemukan atau nonaktif." };
      }
    }
    return handleActionError(error, "deliveries", "updateDeliveryAction");
  }
}

export async function markDeliveryReadyAction(
  input: Record<string, unknown>
): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, WAREHOUSE_STAFF_ROLES);

    const parsed = issueSuratJalanSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data penerbitan surat jalan tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const {
      projectId,
      deliveryId,
      driverName,
      vehiclePlate,
      gatePassStatus,
      notes,
    } = parsed.data;
    await requireProjectAccess(session, projectId);
    const db = getDb();

    const updated = await db.$transaction(async (tx) => {
      const res = await tx.delivery.updateMany({
        where: {
          id: deliveryId,
          projectId,
          status: "REQUESTED",
        },
        data: {
          status: "READY",
          driverName,
          vehiclePlate,
          gatePassStatus,
          ...(notes !== undefined ? { notes } : {}),
        },
      });

      if (res.count > 0) {
        await tx.auditLog.create({
          data: {
            projectId,
            entityType: "DELIVERY",
            entityId: deliveryId,
            action: "ISSUE_SURAT_JALAN",
            newValue: {
              status: "READY",
              driverName,
              vehiclePlate,
              gatePassStatus,
            },
            userId: session.user.id,
          },
        });
      }
      return res;
    });

    if (updated.count === 0) {
      return {
        success: false,
        error:
          "Jadwal pengiriman tidak ditemukan atau surat jalan sudah diterbitkan.",
      };
    }

    revalidatePath(`/projects/${projectId}/materials`);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "deliveries", "markDeliveryReadyAction");
  }
}

export async function shipDeliveryAction(
  input: Record<string, unknown>
): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, WAREHOUSE_STAFF_ROLES);

    const parsed = shipDeliverySchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data konfirmasi muat surat jalan tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const {
      projectId,
      deliveryId,
      driverName,
      vehiclePlate,
      gatePassStatus,
      notes,
      items: checklistItems,
    } = parsed.data;
    await requireProjectAccess(session, projectId);
    const db = getDb();

    await db.$transaction(async (tx) => {
      const updateData: Prisma.DeliveryUpdateManyMutationInput = {
        status: "SHIPPED",
        shippedAt: new Date(),
      };
      if (driverName !== undefined) updateData.driverName = driverName;
      if (vehiclePlate !== undefined) updateData.vehiclePlate = vehiclePlate;
      if (gatePassStatus !== undefined) updateData.gatePassStatus = gatePassStatus;
      if (notes !== undefined) updateData.notes = notes;

      // Idempotent status transition: hanya izinkan dari REQUESTED atau READY
      const claimed = await tx.delivery.updateMany({
        where: {
          id: deliveryId,
          projectId,
          status: { in: ["REQUESTED", "READY"] },
        },
        data: updateData,
      });

      if (claimed.count === 0) {
        throw new Error("SUDAH_DIPROSES");
      }

      const delivery = await tx.delivery.findUniqueOrThrow({
        where: { id: deliveryId },
        include: {
          items: {
            include: {
              material: { select: { id: true, name: true, sku: true } },
              workshopItem: { select: { id: true, code: true, name: true, status: true } },
            },
          },
        },
      });

      const checkMap = new Map(
        (checklistItems ?? []).map((c) => [c.deliveryItemId, c])
      );

      let loadedItemCount = 0;

      for (const item of delivery.items) {
        const plannedQty = Number(item.qty);
        const check = checkMap.get(item.id);
        const isLoaded = check ? check.isLoaded && check.loadedQty > 0 : true;
        const actualLoadedQty = isLoaded
          ? Math.min(plannedQty, check ? check.loadedQty : plannedQty)
          : 0;

        if (isLoaded && actualLoadedQty > 0) {
          loadedItemCount += 1;

          if (item.sourceType === "WORKSHOP" && item.workshopItem) {
            if (item.workshopItem.status !== "READY_TO_SHIP") {
              throw new Error(
                `WORKSHOP_BELUM_SIAP:${item.workshopItem.code} (${item.workshopItem.name})`
              );
            }
            await tx.workshopItem.update({
              where: { id: item.workshopItem.id },
              data: { status: "SHIPPED" },
            });
          }

          await tx.deliveryItem.update({
            where: { id: item.id },
            data: {
              dispatchStatus: "LOADED",
              loadedQty: actualLoadedQty,
              dispatchNote: check?.dispatchNote ?? null,
            },
          });

          if (
            item.sourceType === "MATERIAL" &&
            item.materialId &&
            item.supplyBy === "CONTRACTOR"
          ) {
            const affected = await tx.$executeRaw`
              UPDATE materials
              SET central_stock_qty = central_stock_qty - ${actualLoadedQty}::decimal,
                  updated_at = NOW()
              WHERE id = ${item.materialId}
                AND central_stock_qty >= ${actualLoadedQty}::decimal
            `;
            if (affected === 0) {
              throw new Error(
                `STOK_KURANG:${item.material?.sku ?? item.itemCode ?? "-"} (${item.material?.name ?? item.itemName})`
              );
            }

            const updatedMat = await tx.material.findUniqueOrThrow({
              where: { id: item.materialId },
              select: { centralStockQty: true },
            });

            await tx.stockMovement.create({
              data: {
                projectId,
                materialId: item.materialId,
                deliveryId: delivery.id,
                scope: "CENTRAL",
                type: "OUT",
                qty: actualLoadedQty,
                stockAfter: updatedMat.centralStockQty,
                referenceNote: `Pengiriman ${delivery.deliveryCode}`,
                createdById: session.user.id,
              },
            });
          }

          if (item.sourceType === "INVENTORY" && item.inventoryItemId) {
            const toolQty = Math.round(actualLoadedQty);
            if (toolQty > 0) {
              const affectedInv = await tx.$executeRaw`
                UPDATE inventory_items
                SET qty = qty - ${toolQty},
                    updated_at = NOW()
                WHERE id = ${item.inventoryItemId}
                  AND qty >= ${toolQty}
              `;
              if (affectedInv === 0) {
                throw new Error(
                  `ALAT_KURANG:${item.itemCode ?? "-"} (${item.itemName})`
                );
              }
            }
          }
        } else {
          await tx.deliveryItem.update({
            where: { id: item.id },
            data: {
              dispatchStatus: "NOT_LOADED",
              loadedQty: 0,
              dispatchNote: check?.dispatchNote ?? "Tidak dibawa saat muat",
            },
          });
        }
      }

      if (loadedItemCount === 0) {
        throw new Error("MINIMAL_SATU_DIBAWA");
      }

      await tx.auditLog.create({
        data: {
          projectId,
          entityType: "DELIVERY",
          entityId: delivery.id,
          action: "SHIP",
          newValue: {
            deliveryCode: delivery.deliveryCode,
            status: "SHIPPED",
            loadedItemCount,
            totalItems: delivery.items.length,
          },
          userId: session.user.id,
        },
      });
    });

    revalidatePath(`/projects/${projectId}/materials`);
    revalidatePath(`/projects/${projectId}/workshop`);
    revalidatePath("/catalog");
    revalidatePath("/inventory");
    return { success: true };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "SUDAH_DIPROSES") {
        return {
          success: false,
          error: "Surat jalan sudah dikirim, diterima, atau dibatalkan.",
        };
      }
      if (error.message === "MINIMAL_SATU_DIBAWA") {
        return {
          success: false,
          error: "Minimal 1 barang harus dicentang dibawa untuk memberangkatkan surat jalan.",
        };
      }
      if (error.message.startsWith("WORKSHOP_BELUM_SIAP:")) {
        const label = error.message.replace("WORKSHOP_BELUM_SIAP:", "");
        return {
          success: false,
          error: `Item workshop ${label} belum berstatus Siap Kirim (belum divalidasi PM).`,
        };
      }
      if (error.message.startsWith("STOK_KURANG:")) {
        const label = error.message.replace("STOK_KURANG:", "");
        return {
          success: false,
          error: `Stok gudang pusat tidak mencukupi untuk material ${label}.`,
        };
      }
      if (error.message.startsWith("ALAT_KURANG:")) {
        const label = error.message.replace("ALAT_KURANG:", "");
        return {
          success: false,
          error: `Stok alat kerja ${label} di Master Inventaris tidak mencukupi.`,
        };
      }
    }
    return handleActionError(error, "deliveries", "shipDeliveryAction");
  }
}

export async function createFollowUpDeliveryAction(
  input: Record<string, unknown>
): Promise<ActionResult<{ id: string; deliveryCode: string }>> {
  try {
    const session = await requireAuth();
    requireRole(session, DELIVERY_SCHEDULE_ROLES);

    const parsed = createFollowUpDeliverySchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data jadwal susulan tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const { projectId, sourceDeliveryId, scheduledDate, loadingSlot, notes } =
      parsed.data;
    await requireProjectAccess(session, projectId);
    const db = getDb();

    const now = new Date();
    const ymPrefix = `SJ-AI-${now.getFullYear()}${String(
      now.getMonth() + 1
    ).padStart(2, "0")}-`;

    const created = await db.$transaction(
      async (tx) => {
        const source = await tx.delivery.findFirst({
          where: { id: sourceDeliveryId, projectId },
          include: { items: true },
        });
        if (!source) {
          throw new Error("TIDAK_DITEMUKAN");
        }

        const pendingItems = source.items
          .map((item) => {
            const planned = Number(item.qty);
            const loaded =
              item.dispatchStatus === "NOT_LOADED"
                ? 0
                : Number(item.loadedQty ?? item.qty);
            const remaining = Math.max(0, planned - loaded);
            return { item, remaining };
          })
          .filter((x) => x.remaining > 0);

        if (pendingItems.length === 0) {
          throw new Error("TIDAK_ADA_SISA");
        }

        const lastDelivery = await tx.delivery.findFirst({
          where: { deliveryCode: { startsWith: ymPrefix } },
          orderBy: { deliveryCode: "desc" },
          select: { deliveryCode: true },
        });
        const nextSeq = lastDelivery
          ? Number.parseInt(lastDelivery.deliveryCode.slice(-4), 10) + 1
          : 1;
        const deliveryCode = formatDeliveryCode(now, nextSeq);

        const delivery = await tx.delivery.create({
          data: {
            deliveryCode,
            projectId,
            status: "REQUESTED",
            scheduledDate,
            loadingSlot: loadingSlot ?? source.loadingSlot,
            gatePassStatus: source.gatePassStatus,
            notes:
              notes ?? `Jadwal susulan dari ${source.deliveryCode}`,
            createdById: session.user.id,
            items: {
              create: pendingItems.map(({ item, remaining }) => ({
                sourceType: item.sourceType,
                materialId: item.materialId,
                workshopItemId: item.workshopItemId,
                itemCode: item.itemCode,
                itemName: item.itemName,
                itemUnit: item.itemUnit,
                supplyBy: item.supplyBy,
                qty: remaining,
                note: item.dispatchNote ?? item.note,
              })),
            },
          },
          select: { id: true, deliveryCode: true },
        });

        return delivery;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    revalidatePath(`/projects/${projectId}/materials`);
    return { success: true, data: created };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "TIDAK_DITEMUKAN") {
        return { success: false, error: "Surat jalan asal tidak ditemukan." };
      }
      if (error.message === "TIDAK_ADA_SISA") {
        return {
          success: false,
          error: "Semua barang pada surat jalan ini sudah dibawa.",
        };
      }
    }
    return handleActionError(error, "deliveries", "createFollowUpDeliveryAction");
  }
}

export async function cancelDeliveryAction(input: {
  projectId: string;
  deliveryId: string;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, WAREHOUSE_ROLES);

    const parsed = deliveryActionIdSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "ID surat jalan tidak valid." };
    }

    const { projectId, deliveryId } = parsed.data;
    await requireProjectAccess(session, projectId);
    const db = getDb();

    await db.$transaction(async (tx) => {
      const existing = await tx.delivery.findFirst({
        where: { id: deliveryId, projectId },
        include: { items: true },
      });

      if (!existing) {
        throw new Error("TIDAK_DITEMUKAN");
      }
      if (existing.status === "RECEIVED" || existing.status === "CANCELLED") {
        throw new Error("TIDAK_BISA_BATAL");
      }

      const claimed = await tx.delivery.updateMany({
        where: {
          id: deliveryId,
          projectId,
          status: existing.status,
        },
        data: { status: "CANCELLED" },
      });

      if (claimed.count === 0) {
        throw new Error("TIDAK_BISA_BATAL");
      }

      if (existing.status === "SHIPPED") {
        for (const item of existing.items) {
          if (item.dispatchStatus === "NOT_LOADED") continue;
          const returnQty = Number(item.loadedQty ?? item.qty);
          if (returnQty <= 0) continue;

          if (item.sourceType === "WORKSHOP" && item.workshopItemId) {
            await tx.workshopItem.update({
              where: { id: item.workshopItemId },
              data: { status: "READY_TO_SHIP" },
            });
          }

          if (
            item.sourceType === "MATERIAL" &&
            item.materialId &&
            item.supplyBy === "CONTRACTOR"
          ) {
            const updatedMat = await tx.material.update({
              where: { id: item.materialId },
              data: { centralStockQty: { increment: returnQty } },
              select: { centralStockQty: true },
            });

            await tx.stockMovement.create({
              data: {
                projectId,
                materialId: item.materialId,
                deliveryId: existing.id,
                scope: "CENTRAL",
                type: "IN",
                qty: returnQty,
                stockAfter: updatedMat.centralStockQty,
                referenceNote: `Retur pembatalan ${existing.deliveryCode}`,
                createdById: session.user.id,
              },
            });
          }

          if (item.sourceType === "INVENTORY" && item.inventoryItemId) {
            const returnToolQty = Math.round(returnQty);
            if (returnToolQty > 0) {
              await tx.inventoryItem.update({
                where: { id: item.inventoryItemId },
                data: { qty: { increment: returnToolQty } },
              });
            }
          }
        }
      }

      await tx.auditLog.create({
        data: {
          projectId,
          entityType: "DELIVERY",
          entityId: existing.id,
          action: "CANCEL",
          oldValue: { status: existing.status },
          newValue: { status: "CANCELLED" },
          userId: session.user.id,
        },
      });
    });

    revalidatePath(`/projects/${projectId}/materials`);
    revalidatePath("/catalog");
    revalidatePath("/inventory");
    return { success: true };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "TIDAK_DITEMUKAN") {
        return { success: false, error: "Surat jalan tidak ditemukan." };
      }
      if (error.message === "TIDAK_BISA_BATAL") {
        return {
          success: false,
          error: "Surat jalan yang sudah diterima atau dibatalkan tidak dapat dibatalkan.",
        };
      }
    }
    return handleActionError(error, "deliveries", "cancelDeliveryAction");
  }
}

export async function receiveDeliveryAction(
  input: Record<string, unknown>
): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, FIELD_ROLES);

    const parsed = receiveDeliverySchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Data konfirmasi penerimaan tidak valid.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const { projectId, deliveryId, items } = parsed.data;
    await requireProjectAccess(session, projectId);
    const db = getDb();

    await db.$transaction(async (tx) => {
      const project = await tx.project.findUniqueOrThrow({
        where: { id: projectId },
        select: { requirePhotoPerDeliveryItem: true },
      });

      const delivery = await tx.delivery.findFirst({
        where: { id: deliveryId, projectId },
        include: { items: true },
      });

      if (!delivery) {
        throw new Error("TIDAK_DITEMUKAN");
      }
      if (delivery.status !== "SHIPPED") {
        throw new Error("BELUM_DIKIRIM");
      }

      const shippedItems = delivery.items.filter(
        (i) => i.dispatchStatus !== "NOT_LOADED" && Number(i.loadedQty ?? i.qty) > 0
      );

      if (project.requirePhotoPerDeliveryItem) {
        const itemIds = shippedItems.map((i) => i.id);
        const receiptPhotos = await tx.attachment.findMany({
          where: {
            projectId,
            entityType: "DELIVERY_ITEM",
            entityId: { in: itemIds },
            stage: "RECEIPT",
          },
          select: { entityId: true },
        });
        const photoSet = new Set(receiptPhotos.map((p) => p.entityId));
        const missingItem = shippedItems.find((i) => !photoSet.has(i.id));
        if (missingItem) {
          throw new Error("FOTO_ITEM_WAJIB");
        }
      }

      const claimed = await tx.delivery.updateMany({
        where: { id: deliveryId, projectId, status: "SHIPPED" },
        data: {
          status: "RECEIVED",
          receivedAt: new Date(),
          receivedById: session.user.id,
        },
      });
      if (claimed.count === 0) {
        throw new Error("BELUM_DIKIRIM");
      }

      const inputMap = new Map(items.map((i) => [i.deliveryItemId, i]));

      for (const dbItem of delivery.items) {
        if (
          dbItem.dispatchStatus === "NOT_LOADED" ||
          Number(dbItem.loadedQty ?? dbItem.qty) <= 0
        ) {
          continue;
        }
        const rec = inputMap.get(dbItem.id);
        const shippedQty = Number(dbItem.loadedQty ?? dbItem.qty);
        const receivedQty = rec ? rec.receivedQty : shippedQty;
        const condition = rec ? rec.condition : "OK";
        const note = rec ? rec.note : null;

        await tx.deliveryItem.update({
          where: { id: dbItem.id },
          data: { receivedQty, condition, note },
        });

        if (receivedQty > 0 && dbItem.materialId) {
          const siteMat = await tx.projectMaterial.upsert({
            where: {
              projectId_materialId: {
                projectId,
                materialId: dbItem.materialId,
              },
            },
            update: { siteStockQty: { increment: receivedQty } },
            create: {
              projectId,
              materialId: dbItem.materialId,
              siteStockQty: receivedQty,
              minStock: 0,
            },
            select: { siteStockQty: true },
          });

          await tx.stockMovement.create({
            data: {
              projectId,
              materialId: dbItem.materialId,
              deliveryId: delivery.id,
              scope: "PROJECT_SITE",
              type: "IN",
              qty: receivedQty,
              stockAfter: siteMat.siteStockQty,
              referenceNote: `Penerimaan ${delivery.deliveryCode}`,
              createdById: session.user.id,
            },
          });
        }
      }

      await tx.auditLog.create({
        data: {
          projectId,
          entityType: "DELIVERY",
          entityId: delivery.id,
          action: "RECEIVE",
          newValue: { deliveryCode: delivery.deliveryCode, status: "RECEIVED" },
          userId: session.user.id,
        },
      });
    });

    revalidatePath(`/projects/${projectId}/materials`);
    revalidatePath(`/projects/${projectId}/photos`);
    revalidatePath(`/projects/${projectId}`);
    return { success: true };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "TIDAK_DITEMUKAN") {
        return { success: false, error: "Surat jalan tidak ditemukan." };
      }
      if (error.message === "BELUM_DIKIRIM") {
        return {
          success: false,
          error: "Surat jalan harus berstatus Dikirim untuk dapat dikonfirmasi.",
        };
      }
      if (error.message === "FOTO_ITEM_WAJIB") {
        return {
          success: false,
          error:
            "Setiap item barang wajib memiliki minimal 1 foto bukti penerimaan (RECEIPT) sebelum konfirmasi.",
        };
      }
    }
    return handleActionError(error, "deliveries", "receiveDeliveryAction");
  }
}

/**
 * Mencatat pengembalian alat kerja inventaris dari proyek ke Gudang Pusat
 * serta melacak selisih rusak / hilang. Idempoten & aman terhadap perubahan ulang.
 */
export async function returnInventoryToolAction(input: {
  projectId: string;
  deliveryItemId: string;
  returnedQty: number;
  damagedQty: number;
  lostQty: number;
  returnNote?: string | null;
}): Promise<ActionResult> {
  try {
    const session = await requireAuth();
    requireRole(session, FIELD_ROLES);

    const parsed = returnInventoryToolSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ??
          "Data pengembalian alat tidak valid.",
      };
    }

    const {
      projectId,
      deliveryItemId,
      returnedQty,
      damagedQty,
      lostQty,
      returnNote,
    } = parsed.data;
    await requireProjectAccess(session, projectId);
    const db = getDb();

    await db.$transaction(async (tx) => {
      const item = await tx.deliveryItem.findFirst({
        where: {
          id: deliveryItemId,
          sourceType: "INVENTORY",
          delivery: { projectId },
        },
        select: {
          id: true,
          inventoryItemId: true,
          itemCode: true,
          itemName: true,
          qty: true,
          loadedQty: true,
          receivedQty: true,
          returnedQty: true,
          damagedQty: true,
          lostQty: true,
          returnNote: true,
          delivery: {
            select: { id: true, deliveryCode: true, status: true },
          },
        },
      });

      if (!item) {
        throw new Error("ITEM_TIDAK_DITEMUKAN");
      }
      if (item.delivery.status !== "RECEIVED") {
        throw new Error("BELUM_DITERIMA");
      }

      const maxQty = Math.round(
        Number(item.receivedQty ?? item.loadedQty ?? item.qty)
      );
      if (returnedQty + damagedQty + lostQty > maxQty) {
        throw new Error(`MELEBIHI_QTY:${maxQty}`);
      }

      const deltaReturned = returnedQty - item.returnedQty;
      if (item.inventoryItemId && deltaReturned !== 0) {
        if (deltaReturned > 0) {
          await tx.inventoryItem.update({
            where: { id: item.inventoryItemId },
            data: { qty: { increment: deltaReturned } },
          });
        } else {
          const deduct = -deltaReturned;
          const affected = await tx.$executeRaw`
            UPDATE inventory_items
            SET qty = qty - ${deduct},
                updated_at = NOW()
            WHERE id = ${item.inventoryItemId}
              AND qty >= ${deduct}
          `;
          if (affected === 0) {
            throw new Error("STOK_INVENTARIS_KURANG");
          }
        }
      }

      await tx.deliveryItem.update({
        where: { id: item.id },
        data: {
          returnedQty,
          damagedQty,
          lostQty,
          returnNote,
          returnedAt: new Date(),
          returnedById: session.user.id,
        },
      });

      await tx.auditLog.create({
        data: {
          projectId,
          entityType: "INVENTORY_ITEM",
          entityId: item.inventoryItemId ?? item.id,
          action: "RETURN",
          oldValue: {
            returnedQty: item.returnedQty,
            damagedQty: item.damagedQty,
            lostQty: item.lostQty,
          },
          newValue: {
            deliveryCode: item.delivery.deliveryCode,
            itemCode: item.itemCode,
            itemName: item.itemName,
            receivedQty: maxQty,
            returnedQty,
            damagedQty,
            lostQty,
            remainingAtSite: maxQty - (returnedQty + damagedQty + lostQty),
            returnNote,
          },
          userId: session.user.id,
        },
      });
    });

    revalidatePath(`/projects/${projectId}/materials`);
    revalidatePath(`/projects/${projectId}/preparing`);
    revalidatePath("/inventory");
    return { success: true };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "ITEM_TIDAK_DITEMUKAN") {
        return { success: false, error: "Item alat inventaris tidak ditemukan." };
      }
      if (error.message === "BELUM_DITERIMA") {
        return {
          success: false,
          error:
            "Pengembalian hanya dapat dicatat untuk surat jalan yang sudah diterima di lapangan.",
        };
      }
      if (error.message.startsWith("MELEBIHI_QTY:")) {
        const max = error.message.replace("MELEBIHI_QTY:", "");
        return {
          success: false,
          error: `Total kembali + rusak + hilang tidak boleh melebihi jumlah diterima di proyek (${max}).`,
        };
      }
      if (error.message === "STOK_INVENTARIS_KURANG") {
        return {
          success: false,
          error:
            "Stok di Master Inventaris tidak mencukupi untuk mengurangi jumlah pengembalian.",
        };
      }
    }
    return handleActionError(error, "deliveries", "returnInventoryToolAction");
  }
}
