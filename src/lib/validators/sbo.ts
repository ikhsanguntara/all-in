import { z } from "zod";
import { SBO_ITEM_CONDITIONS } from "@/lib/constants";

const optionalDateSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((val) => {
    if (!val) return null;
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? null : d;
  });

export const createSboItemSchema = z.object({
  projectId: z.string().min(1, "projectId wajib diisi"),
  itemName: z
    .string()
    .trim()
    .min(2, "Nama barang SBO minimal 2 karakter")
    .max(120, "Nama barang maksimal 120 karakter"),
  qty: z.coerce
    .number({ message: "Qty rencana harus berupa angka" })
    .positive("Qty rencana harus lebih dari 0"),
  receivedQty: z.coerce
    .number({ message: "Qty diterima harus berupa angka" })
    .min(0, "Qty diterima tidak boleh negatif")
    .optional()
    .default(0),
  unit: z
    .string()
    .trim()
    .min(1, "Satuan wajib diisi")
    .max(30, "Satuan maksimal 30 karakter"),
  clientDoNumber: z
    .string()
    .trim()
    .max(80, "Nomor DO client maksimal 80 karakter")
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
  receivedDate: optionalDateSchema,
  condition: z
    .enum(SBO_ITEM_CONDITIONS, { message: "Kondisi barang tidak valid" })
    .default("NOT_RECEIVED"),
  note: z
    .string()
    .trim()
    .max(250, "Catatan maksimal 250 karakter")
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
});

export const updateSboItemSchema = z.object({
  projectId: z.string().min(1, "projectId wajib diisi"),
  sboItemId: z.string().min(1, "ID item SBO wajib diisi"),
  itemName: z
    .string()
    .trim()
    .min(2, "Nama barang SBO minimal 2 karakter")
    .max(120, "Nama barang maksimal 120 karakter")
    .optional(),
  qty: z.coerce
    .number({ message: "Qty rencana harus berupa angka" })
    .positive("Qty rencana harus lebih dari 0")
    .optional(),
  receivedQty: z.coerce
    .number({ message: "Qty diterima harus berupa angka" })
    .min(0, "Qty diterima tidak boleh negatif")
    .optional(),
  unit: z
    .string()
    .trim()
    .min(1, "Satuan wajib diisi")
    .max(30, "Satuan maksimal 30 karakter")
    .optional(),
  condition: z.enum(SBO_ITEM_CONDITIONS, {
    message: "Kondisi barang tidak valid",
  }),
  clientDoNumber: z
    .string()
    .trim()
    .max(80)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
  receivedDate: optionalDateSchema,
  note: z
    .string()
    .trim()
    .max(250)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
});

export const deleteSboItemSchema = z.object({
  projectId: z.string().min(1, "projectId wajib diisi"),
  sboItemId: z.string().min(1, "ID item SBO wajib diisi"),
});
