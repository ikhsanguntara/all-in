import { z } from "zod";

export const createParamGroupSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Kode group minimal 2 karakter")
    .max(50)
    .transform((v) => v.toUpperCase().replace(/\s+/g, "_")),
  name: z.string().trim().min(2, "Nama group minimal 2 karakter").max(100),
  description: z
    .string()
    .trim()
    .max(250)
    .optional()
    .nullable()
    .transform((v) => v || null),
});

export const updateParamGroupSchema = createParamGroupSchema.extend({
  id: z.string().min(1),
  isActive: z.boolean(),
});

export const createParamSchema = z.object({
  groupId: z.string().min(1, "Group wajib dipilih"),
  code: z
    .string()
    .trim()
    .min(1, "Kode parameter wajib diisi")
    .max(50)
    .transform((v) => v.toUpperCase().replace(/\s+/g, "_")),
  label: z.string().trim().min(1, "Label tampilan wajib diisi").max(100),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

export const updateParamSchema = createParamSchema.extend({
  id: z.string().min(1),
  isActive: z.boolean(),
});

export const toggleParamStatusSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean(),
});
