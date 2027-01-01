import { z } from "zod";
import {
  DELIVERY_ITEM_CONDITIONS,
  DELIVERY_ITEM_SOURCES,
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

const deliveryItemInputSchema = z
  .object({
    sourceType: z.enum(DELIVERY_ITEM_SOURCES).default("MATERIAL"),
    materialId: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null)),
    workshopItemId: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null)),
    inventoryItemId: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null)),
    itemCode: z
      .string()
      .trim()
      .max(60)
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null)),
    itemName: z
      .string()
      .trim()
      .max(160)
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null)),
    itemUnit: z
      .string()
      .trim()
      .max(30)
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : "pcs")),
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
  .superRefine((val, ctx) => {
    if (val.sourceType === "MATERIAL" && !val.materialId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Material katalog wajib dipilih",
        path: ["materialId"],
      });
    }
    if (val.sourceType === "WORKSHOP" && !val.workshopItemId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Item workshop wajib dipilih",
        path: ["workshopItemId"],
      });
    }
    if (val.sourceType === "INVENTORY" && !val.inventoryItemId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Alat kerja inventaris wajib dipilih",
        path: ["inventoryItemId"],
      });
    }
    if (val.sourceType === "CUSTOM" && (!val.itemName || val.itemName.length < 2)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Nama barang manual wajib diisi (minimal 2 karakter)",
        path: ["itemName"],
      });
    }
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
    .array(deliveryItemInputSchema)
    .min(1, "Minimal 1 item barang wajib ditambahkan"),
});

export const deliveryActionIdSchema = z.object({
  projectId: z.string().min(1, "projectId wajib diisi"),
  deliveryId: z.string().min(1, "deliveryId wajib diisi"),
});

export const updateDeliverySchema = createDeliverySchema.extend({
  deliveryId: z.string().min(1, "deliveryId wajib diisi"),
});

export const issueSuratJalanSchema = z.object({
  projectId: z.string().min(1, "projectId wajib diisi"),
  deliveryId: z.string().min(1, "deliveryId wajib diisi"),
  driverName: z
    .string()
    .trim()
    .min(2, "Nama driver wajib diisi (minimal 2 karakter)")
    .max(80),
  vehiclePlate: z
    .string()
    .trim()
    .min(2, "Plat nomor kendaraan wajib diisi")
    .max(30),
  gatePassStatus: z.enum(GATE_PASS_STATUSES).default("NOT_NEEDED"),
  notes: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const shipDeliverySchema = z.object({
  projectId: z.string().min(1, "projectId wajib diisi"),
  deliveryId: z.string().min(1, "deliveryId wajib diisi"),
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
  gatePassStatus: z.enum(GATE_PASS_STATUSES).optional(),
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
        deliveryItemId: z.string().min(1),
        isLoaded: z.boolean(),
        loadedQty: z.coerce
          .number({ message: "Qty muat harus berupa angka" })
          .min(0, "Qty muat tidak boleh negatif"),
        dispatchNote: z
          .string()
          .trim()
          .max(200)
          .optional()
          .nullable()
          .transform((v) => (v && v.length > 0 ? v : null)),
      })
    )
    .optional(),
});

export const createFollowUpDeliverySchema = z.object({
  projectId: z.string().min(1, "projectId wajib diisi"),
  sourceDeliveryId: z.string().min(1, "sourceDeliveryId wajib diisi"),
  scheduledDate: z.coerce.date({ message: "Tanggal kirim susulan tidak valid" }),
  loadingSlot: z
    .string()
    .trim()
    .max(50)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  notes: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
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

export const returnInventoryToolSchema = z.object({
  projectId: z.string().min(1, "projectId wajib diisi"),
  deliveryItemId: z.string().min(1, "deliveryItemId wajib diisi"),
  returnedQty: z.coerce
    .number({ message: "Qty kembali baik harus berupa angka" })
    .int("Qty kembali baik harus bilangan bulat")
    .min(0, "Qty kembali baik tidak boleh negatif"),
  damagedQty: z.coerce
    .number({ message: "Qty rusak harus berupa angka" })
    .int("Qty rusak harus bilangan bulat")
    .min(0, "Qty rusak tidak boleh negatif"),
  lostQty: z.coerce
    .number({ message: "Qty hilang harus berupa angka" })
    .int("Qty hilang harus bilangan bulat")
    .min(0, "Qty hilang tidak boleh negatif"),
  returnNote: z
    .string()
    .trim()
    .max(500, "Catatan pengembalian maksimal 500 karakter")
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
});
