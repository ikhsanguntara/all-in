import { z } from "zod";
import { WORKSHOP_ITEM_STATUSES } from "@/lib/constants";

const optionalDate = z
  .union([z.string(), z.date(), z.null(), z.undefined()])
  .transform((v) => {
    if (!v) return null;
    const d = v instanceof Date ? v : new Date(v);
    return Number.isNaN(d.getTime()) ? null : d;
  });

export const createWorkshopItemSchema = z.object({
  projectId: z.string().min(1),
  code: z
    .string()
    .trim()
    .min(1, "Kode item wajib diisi")
    .max(40, "Kode item maksimal 40 karakter")
    .transform((v) => v.toUpperCase()),
  name: z
    .string()
    .trim()
    .min(2, "Nama barang workshop wajib diisi")
    .max(150),
  spec: z
    .string()
    .trim()
    .min(2, "Detail spesifikasi barang wajib diisi")
    .max(1000),
  qty: z.coerce
    .number({ message: "Qty harus berupa angka" })
    .positive("Qty harus lebih dari 0"),
  unit: z.string().trim().min(1, "Satuan wajib diisi").max(30),
  targetDate: optionalDate,
});

export const updateWorkshopProgressSchema = z.object({
  projectId: z.string().min(1),
  itemId: z.string().min(1),
  progressPct: z.coerce.number().int().min(0).max(100),
  status: z.enum(WORKSHOP_ITEM_STATUSES),
  workshopNote: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform((v) => v || null),
});

export const reviewWorkshopItemSchema = z.object({
  projectId: z.string().min(1),
  itemId: z.string().min(1),
  decision: z.enum(["APPROVE", "REVISE"]),
  pmNote: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform((v) => v || null),
});

export const shipWorkshopItemSchema = z.object({
  projectId: z.string().min(1),
  itemId: z.string().min(1),
});

export const copyWorkshopItemsSchema = z.object({
  projectId: z.string().min(1, "ID proyek wajib diisi"),
  sourceProjectId: z.string().min(1, "Proyek referensi wajib dipilih"),
});
