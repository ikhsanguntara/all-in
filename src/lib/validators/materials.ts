import { z } from "zod";

export const createMaterialSchema = z.object({
  sku: z
    .string()
    .trim()
    .min(2, "SKU minimal 2 karakter")
    .max(50, "SKU maksimal 50 karakter")
    .transform((v) => v.toUpperCase()),
  name: z
    .string()
    .trim()
    .min(2, "Nama material minimal 2 karakter")
    .max(150, "Nama material maksimal 150 karakter"),
  unit: z
    .string()
    .trim()
    .min(1, "Satuan wajib diisi")
    .max(30, "Satuan maksimal 30 karakter"),
  minStock: z.coerce
    .number({ message: "Stok minimum harus berupa angka" })
    .min(0, "Stok minimum tidak boleh negatif"),
});

export const updateMaterialSchema = createMaterialSchema.extend({
  id: z.string().min(1, "ID material wajib diisi"),
  isActive: z.boolean(),
});

export const toggleMaterialStatusSchema = z.object({
  id: z.string().min(1, "ID material wajib diisi"),
  isActive: z.boolean(),
});

export type CreateMaterialInput = z.infer<typeof createMaterialSchema>;
export type UpdateMaterialInput = z.infer<typeof updateMaterialSchema>;
