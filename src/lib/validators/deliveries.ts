import { z } from "zod";
import {
  DELIVERY_ITEM_CONDITIONS,
  GATE_PASS_STATUSES,
  STOCK_MOVEMENT_TYPES,
  SUPPLY_BY_OPTIONS,
} from "@/lib/constants";

export const adjustCentralStockSchema = z.object({
  materialId: z.string().min(1, "Material wajib dipilih"),
  type: z.enum(STOCK_MOVEMENT_TYPES, { message: "Tipe mutasi tidak valid" }),
  qty: z.coerce
    .number({ message: "Jumlah harus berupa angka" })
    .positive("Jumlah harus lebih dari 0"),
  referenceNote: z
    .string()
    .trim()
    .min(2, "Catatan mutasi wajib diisi")
    .max(200, "Catatan maksimal 200 karakter"),
});

export const adjustProjectStockSchema = adjustCentralStockSchema.extend({
  projectId: z.string().min(1, "projectId wajib diisi"),
});

export const createDeliverySchema = z.object({
  projectId: z.string().min(1, "projectId wajib diisi"),
  scheduledDate: z.coerce.date({ message: "Tanggal kirim tidak valid" }),
  loadingSlot: z
    .string()
    .trim()
    .max(50)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  driverName: z
    .string()
    .trim()
    .max(80)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  vehiclePlate: z
    .string()
    .trim()
    .max(30)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  gatePassStatus: z
    .enum(GATE_PASS_STATUSES)
    .optional()
    .default("NOT_NEEDED"),
  notes: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  items: z
    .array(
      z.object({
        materialId: z.string().min(1, "Material wajib dipilih"),
        supplyBy: z.enum(SUPPLY_BY_OPTIONS).default("CONTRACTOR"),
        qty: z.coerce
          .number({ message: "Qty harus berupa angka" })
          .positive("Qty harus lebih dari 0"),
        note: z
          .string()
          .trim()
          .max(200)
          .optional()
          .nullable()
          .transform((v) => (v && v.length > 0 ? v : null)),
      })
    )
    .min(1, "Minimal 1 item barang wajib ditambahkan"),
});

export const deliveryActionIdSchema = z.object({
  projectId: z.string().min(1, "projectId wajib diisi"),
  deliveryId: z.string().min(1, "deliveryId wajib diisi"),
});

export const receiveDeliverySchema = z.object({
  projectId: z.string().min(1, "projectId wajib diisi"),
  deliveryId: z.string().min(1, "deliveryId wajib diisi"),
  items: z
    .array(
      z.object({
        deliveryItemId: z.string().min(1),
        receivedQty: z.coerce
          .number({ message: "Qty diterima harus berupa angka" })
          .min(0, "Qty diterima tidak boleh negatif"),
        condition: z.enum(DELIVERY_ITEM_CONDITIONS, {
          message: "Kondisi barang wajib dipilih",
        }),
        note: z
          .string()
          .trim()
          .max(200)
          .optional()
          .nullable()
          .transform((v) => (v && v.length > 0 ? v : null)),
      })
    )
    .min(1, "Item penerimaan wajib diisi"),
});
