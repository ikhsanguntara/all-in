"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { type ActionResult, handleActionError } from "@/lib/action-utils";
import { requireAuth, requireProjectAccess, requireRole } from "@/lib/auth";
import {
  FIELD_ROLES,
  USER_ROLES,
  WAREHOUSE_ROLES,
} from "@/lib/constants";
import { getDb } from "@/lib/db";
import { formatDeliveryCode } from "@/lib/formatters";
import {
  adjustCentralStockSchema,
  adjustProjectStockSchema,
  createDeliverySchema,
  deliveryActionIdSchema,
  receiveDeliverySchema,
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

export async function createDeliveryAction(
  input: Record<string, unknown>
): Promise<ActionResult<{ id: string; deliveryCode: string }>> {
  try {
    const session = await requireAuth();
    requireRole(session, WAREHOUSE_ROLES);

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
              create: data.items.map((item) => ({
                materialId: item.materialId,
                supplyBy: item.supplyBy,
                qty: item.qty,
                note: item.note,
              })),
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
              itemCount: data.items.length,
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
    return handleActionError(error, "deliveries", "createDeliveryAction");
  }
}

export async function markDeliveryReadyAction(input: {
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

    const updated = await db.delivery.updateMany({
      where: {
        id: deliveryId,
        projectId,
        status: "REQUESTED",
      },
      data: { status: "READY" },
    });

    if (updated.count === 0) {
      return {
        success: false,
        error: "Surat jalan tidak dalam status Diminta atau sudah diproses.",
      };
    }

    revalidatePath(`/projects/${projectId}/materials`);
    return { success: true };
  } catch (error) {
    return handleActionError(error, "deliveries", "markDeliveryReadyAction");
  }
}

export async function shipDeliveryAction(input: {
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
      // Idempotent status transition: hanya izinkan dari REQUESTED atau READY
      const claimed = await tx.delivery.updateMany({
        where: {
          id: deliveryId,
          projectId,
          status: { in: ["REQUESTED", "READY"] },
        },
        data: {
          status: "SHIPPED",
          shippedAt: new Date(),
        },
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
            },
          },
        },
      });

      for (const item of delivery.items) {
        if (item.supplyBy !== "CONTRACTOR") {
          continue;
        }
        const qtyNum = Number(item.qty);
        const affected = await tx.$executeRaw`
          UPDATE materials
          SET central_stock_qty = central_stock_qty - ${qtyNum}::decimal,
              updated_at = NOW()
          WHERE id = ${item.materialId}
            AND central_stock_qty >= ${qtyNum}::decimal
        `;
        if (affected === 0) {
          throw new Error(`STOK_KURANG:${item.material.sku} (${item.material.name})`);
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
            qty: item.qty,
            stockAfter: updatedMat.centralStockQty,
            referenceNote: `Pengiriman ${delivery.deliveryCode}`,
            createdById: session.user.id,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          projectId,
          entityType: "DELIVERY",
          entityId: delivery.id,
          action: "SHIP",
          newValue: { deliveryCode: delivery.deliveryCode, status: "SHIPPED" },
          userId: session.user.id,
        },
      });
    });

    revalidatePath(`/projects/${projectId}/materials`);
    revalidatePath("/catalog");
    return { success: true };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "SUDAH_DIPROSES") {
        return {
          success: false,
          error: "Surat jalan sudah dikirim, diterima, atau dibatalkan.",
        };
      }
      if (error.message.startsWith("STOK_KURANG:")) {
        const label = error.message.replace("STOK_KURANG:", "");
        return {
          success: false,
          error: `Stok gudang pusat tidak mencukupi untuk material ${label}.`,
        };
      }
    }
    return handleActionError(error, "deliveries", "shipDeliveryAction");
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
          if (item.supplyBy !== "CONTRACTOR") continue;

          const updatedMat = await tx.material.update({
            where: { id: item.materialId },
            data: { centralStockQty: { increment: item.qty } },
            select: { centralStockQty: true },
          });

          await tx.stockMovement.create({
            data: {
              projectId,
              materialId: item.materialId,
              deliveryId: existing.id,
              scope: "CENTRAL",
              type: "IN",
              qty: item.qty,
              stockAfter: updatedMat.centralStockQty,
              referenceNote: `Retur pembatalan ${existing.deliveryCode}`,
              createdById: session.user.id,
            },
          });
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

      if (project.requirePhotoPerDeliveryItem) {
        const itemIds = delivery.items.map((i) => i.id);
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
        const missingItem = delivery.items.find((i) => !photoSet.has(i.id));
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
        const rec = inputMap.get(dbItem.id);
        const receivedQty = rec ? rec.receivedQty : Number(dbItem.qty);
        const condition = rec ? rec.condition : "OK";
        const note = rec ? rec.note : null;

        await tx.deliveryItem.update({
          where: { id: dbItem.id },
          data: { receivedQty, condition, note },
        });

        if (receivedQty > 0) {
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
