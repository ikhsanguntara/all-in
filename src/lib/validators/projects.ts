import { z } from "zod";
import {
  PROJECT_MEMBER_ROLES,
  PROJECT_STATUSES,
  WORK_SHIFTS,
} from "@/lib/constants";

export const projectExistingItemSchema = z.object({
  itemType: z
    .string()
    .trim()
    .min(1, "Jenis item eksisting wajib dipilih")
    .max(80, "Jenis item maksimal 80 karakter"),
  value: z
    .string()
    .trim()
    .min(1, "Jumlah / spesifikasi item wajib diisi")
    .max(120, "Jumlah / spesifikasi maksimal 120 karakter"),
  note: z
    .string()
    .trim()
    .max(200, "Catatan maksimal 200 karakter")
    .optional()
    .nullable()
    .transform((val) => (val ? val : null)),
});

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

const projectBaseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Nama proyek minimal 3 karakter")
    .max(120, "Nama proyek maksimal 120 karakter"),
  mallName: z
    .string()
    .trim()
    .min(2, "Nama mall wajib diisi")
    .max(100, "Nama mall maksimal 100 karakter"),
  unitCode: z
    .string()
    .trim()
    .min(1, "Kode unit wajib diisi")
    .max(50, "Kode unit maksimal 50 karakter"),
  location: z
    .string()
    .trim()
    .min(2, "Lokasi wajib diisi")
    .max(150, "Lokasi maksimal 150 karakter"),
  client: z
    .string()
    .trim()
    .min(2, "Nama klien / brand wajib diisi")
    .max(100, "Nama klien maksimal 100 karakter"),
  contractor: z
    .string()
    .trim()
    .min(2, "Nama kontraktor wajib diisi")
    .max(100, "Nama kontraktor maksimal 100 karakter"),
  category: z
    .string()
    .trim()
    .min(2, "Kategori proyek wajib diisi")
    .max(80, "Kategori maksimal 80 karakter"),
  projectType: z
    .string()
    .trim()
    .min(2, "Tipe proyek wajib diisi")
    .max(80, "Tipe proyek maksimal 80 karakter"),
  workShift: z.enum(WORK_SHIFTS, { message: "Shift kerja tidak valid" }),
  startDate: z.coerce.date({ message: "Tanggal mulai tidak valid" }),
  endDate: z.coerce.date({ message: "Tanggal selesai tidak valid" }),
  targetOpeningDate: optionalDateSchema,
  retentionEndDate: optionalDateSchema,
  status: z.enum(PROJECT_STATUSES, { message: "Status proyek tidak valid" }),
  existingItems: z.array(projectExistingItemSchema).max(50).optional().default([]),
  requireReviewBeforeDone: z.boolean().default(true),
  requirePhotoPerDeliveryItem: z.boolean().default(true),
  requireAfterPhotoToComplete: z.boolean().default(true),
});

export const createProjectSchema = projectBaseSchema
  .extend({
    memberUserIds: z.array(z.string().min(1)).optional().default([]),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "Tanggal selesai harus sama atau setelah tanggal mulai",
    path: ["endDate"],
  });

export const updateProjectSchema = projectBaseSchema
  .extend({
    id: z.string().min(1, "ID proyek wajib diisi"),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "Tanggal selesai harus sama atau setelah tanggal mulai",
    path: ["endDate"],
  });

export const upsertProjectMemberSchema = z.object({
  projectId: z.string().min(1, "ID proyek wajib diisi"),
  userId: z.string().min(1, "User wajib dipilih"),
  projectRole: z.enum(PROJECT_MEMBER_ROLES, {
    message: "Role anggota proyek tidak valid",
  }),
});

export const removeProjectMemberSchema = z.object({
  projectId: z.string().min(1, "ID proyek wajib diisi"),
  memberId: z.string().min(1, "ID anggota wajib diisi"),
});

export const deleteProjectSchema = z.object({
  projectId: z.string().min(1, "ID proyek wajib diisi"),
  confirmName: z.string().trim().min(1, "Ketik nama proyek untuk konfirmasi"),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
