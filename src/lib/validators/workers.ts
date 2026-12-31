import { z } from "zod";

export const createWorkerSchema = z.object({
  projectId: z.string().min(1, "ID proyek wajib diisi"),
  name: z
    .string()
    .trim()
    .min(2, "Nama tukang minimal 2 karakter")
    .max(100, "Nama tukang maksimal 100 karakter"),
  phone: z
    .string()
    .trim()
    .max(30, "Nomor HP maksimal 30 karakter")
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  specialty: z
    .string()
    .trim()
    .min(2, "Keahlian tukang wajib diisi")
    .max(80, "Keahlian maksimal 80 karakter"),
});

export const updateWorkerSchema = createWorkerSchema.extend({
  id: z.string().min(1, "ID tukang wajib diisi"),
  isActive: z.boolean(),
});

export const toggleWorkerStatusSchema = z.object({
  id: z.string().min(1, "ID tukang wajib diisi"),
  projectId: z.string().min(1, "ID proyek wajib diisi"),
  isActive: z.boolean(),
});
