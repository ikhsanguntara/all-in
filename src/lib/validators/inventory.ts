import { z } from "zod";
import { INVENTORY_CONDITIONS } from "@/lib/constants";

const inventoryBaseSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Kode inventaris minimal 2 karakter")
    .max(40, "Kode inventaris maksimal 40 karakter")
    .transform((v) => v.toUpperCase()),
  name: z
    .string()
    .trim()
    .min(2, "Nama alat kerja minimal 2 karakter")
    .max(120, "Nama alat kerja maksimal 120 karakter"),
  category: z
    .string()
    .trim()
    .min(2, "Kategori wajib dipilih")
    .max(80, "Kategori maksimal 80 karakter"),
  unit: z
    .string()
    .trim()
    .min(1, "Satuan wajib diisi")
    .max(30, "Satuan maksimal 30 karakter"),
  qty: z.coerce
    .number({ message: "Qty harus berupa angka bulat" })
    .int("Qty harus berupa angka bulat")
    .min(0, "Qty tidak boleh negatif")
    .max(100000, "Qty maksimal 100.000"),
  condition: z.enum(INVENTORY_CONDITIONS, {
    message: "Kondisi barang tidak valid",
  }),
  location: z
    .string()
    .trim()
    .max(120, "Lokasi maksimal 120 karakter")
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
  note: z
    .string()
    .trim()
    .max(250, "Catatan maksimal 250 karakter")
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
});

export const createInventoryItemSchema = inventoryBaseSchema;

export const updateInventoryItemSchema = inventoryBaseSchema.extend({
  id: z.string().min(1, "ID inventaris wajib diisi"),
  isActive: z.boolean().default(true),
});

export const toggleInventoryItemStatusSchema = z.object({
  id: z.string().min(1, "ID inventaris wajib diisi"),
  isActive: z.boolean(),
});

export type CreateInventoryItemInput = z.infer<typeof createInventoryItemSchema>;
export type UpdateInventoryItemInput = z.infer<typeof updateInventoryItemSchema>;
