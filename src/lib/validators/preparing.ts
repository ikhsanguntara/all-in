import { z } from "zod";
import {
  MATERIAL_ORDER_STATUSES,
  MATERIAL_REQUEST_STATUSES,
  MATERIAL_REQUEST_TYPES,
} from "@/lib/constants";

const optionalPositiveDecimalSchema = z.preprocess(
  (val) => {
    if (val === "" || val === null || val === undefined) return null;
    if (typeof val === "string") {
      const trimmed = val.trim();
      if (!trimmed) return null;
      return Number(trimmed);
    }
    return val;
  },
  z
    .number({ message: "Qty harus berupa angka" })
    .positive("Qty harus lebih dari 0")
    .nullable()
    .optional()
);

export const createMaterialSpecSchema = z.object({
  projectId: z.string().min(1, "projectId wajib diisi"),
  category: z
    .string()
    .trim()
    .min(1, "Kategori wajib diisi")
    .max(80, "Kategori maksimal 80 karakter"),
  itemName: z
    .string()
    .trim()
    .min(2, "Nama item material minimal 2 karakter")
    .max(200, "Nama item maksimal 200 karakter"),
  brand: z
    .string()
    .trim()
    .max(120)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
  code: z
    .string()
    .trim()
    .max(250)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
  specification: z
    .string()
    .trim()
    .min(1, "Spesifikasi / tipe wajib diisi")
    .max(300, "Spesifikasi maksimal 300 karakter"),
  locationArea: z
    .string()
    .trim()
    .max(400)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
  supplier: z
    .string()
    .trim()
    .max(200)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
  pic: z
    .string()
    .trim()
    .max(150)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
  qty: optionalPositiveDecimalSchema,
  unit: z
    .string()
    .trim()
    .max(40)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
  price: optionalPositiveDecimalSchema,
  sampleStatus: z
    .string()
    .trim()
    .max(80)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
  orderStatus: z
    .enum(MATERIAL_ORDER_STATUSES, { message: "Status order tidak valid" })
    .default("NEED_ORDER"),
  note: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
});

export const updateMaterialSpecStatusSchema = z.object({
  projectId: z.string().min(1, "projectId wajib diisi"),
  specId: z.string().min(1, "ID material spec wajib diisi"),
  orderStatus: z.enum(MATERIAL_ORDER_STATUSES, {
    message: "Status order tidak valid",
  }),
});

export const deleteMaterialSpecSchema = z.object({
  projectId: z.string().min(1, "projectId wajib diisi"),
  specId: z.string().min(1, "ID material spec wajib diisi"),
});

export const copyMaterialSpecsSchema = z.object({
  projectId: z.string().min(1, "projectId wajib diisi"),
  sourceProjectId: z.string().min(1, "Proyek referensi wajib dipilih"),
});

export const createMaterialRequestSchema = z
  .object({
    projectId: z.string().min(1, "projectId wajib diisi"),
    category: z
      .string()
      .trim()
      .min(1, "Kategori wajib dipilih")
      .max(80, "Kategori maksimal 80 karakter"),
    requestType: z.enum(MATERIAL_REQUEST_TYPES).default("MATERIAL"),
    inventoryItemId: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((v) => (v ? v : null)),
    itemName: z
      .string()
      .trim()
      .max(120, "Nama item maksimal 120 karakter")
      .optional()
      .default(""),
    qty: z.coerce
      .number({ message: "Qty harus berupa angka" })
      .positive("Qty harus lebih dari 0"),
    unit: z
      .string()
      .trim()
      .max(30, "Satuan maksimal 30 karakter")
      .optional()
      .default("pcs"),
    note: z
      .string()
      .trim()
      .max(250)
      .optional()
      .nullable()
      .transform((v) => (v ? v : null)),
  })
  .superRefine((val, ctx) => {
    if (val.requestType === "TOOL" && !val.inventoryItemId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Alat kerja dari Master Inventaris wajib dipilih",
        path: ["inventoryItemId"],
      });
    }
    if (val.requestType === "MATERIAL" && val.itemName.trim().length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Nama bahan minimal 2 karakter",
        path: ["itemName"],
      });
    }
  });

export const updateMaterialRequestStatusSchema = z.object({
  projectId: z.string().min(1, "projectId wajib diisi"),
  requestId: z.string().min(1, "ID pengajuan wajib diisi"),
  status: z.enum(MATERIAL_REQUEST_STATUSES, {
    message: "Status pengajuan tidak valid",
  }),
});

export const deleteMaterialRequestSchema = z.object({
  projectId: z.string().min(1, "projectId wajib diisi"),
  requestId: z.string().min(1, "ID pengajuan wajib diisi"),
});
