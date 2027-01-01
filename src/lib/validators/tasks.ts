import { z } from "zod";
import {
  PERMIT_STATUSES,
  PERMIT_TYPES,
  SUPPLY_BY_OPTIONS,
  TASK_ORIGINS,
  TASK_STATUSES,
  WORK_SHIFTS,
} from "@/lib/constants";

const optionalNum = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .optional()
  .transform((v) => {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    return Number.isNaN(n) ? null : n;
  });

const optionalDate = z
  .union([z.string(), z.date(), z.null(), z.undefined()])
  .optional()
  .transform((v) => {
    if (!v) return null;
    const d = v instanceof Date ? v : new Date(v);
    return Number.isNaN(d.getTime()) ? null : d;
  });

const taskBaseSchema = z.object({
  projectId: z.string().min(1),
  workerId: z.string().optional().nullable().transform((v) => v || null),
  orderNo: z.coerce.number().int().min(1).default(1),
  categoryCode: z.string().trim().max(20).optional().nullable().transform((v) => v || null),
  categoryName: z.string().trim().min(1, "Nama kategori wajib diisi").max(120),
  categorySortIndex: z.coerce.number().int().min(0).default(1),
  subCategoryName: z.string().trim().max(120).optional().nullable().transform((v) => v || null),
  origin: z.enum(TASK_ORIGINS).default("BASE"),
  supplyBy: z.enum(SUPPLY_BY_OPTIONS).default("CONTRACTOR"),
  targetArrivalDate: optionalDate,
  title: z.string().trim().min(2, "Judul pekerjaan wajib diisi").max(200),
  notes: z.string().trim().max(500).optional().nullable().transform((v) => v || null),
  volume: optionalNum,
  unit: z.string().trim().max(30).optional().nullable().transform((v) => v || null),
  weight: optionalNum,
  startDate: z.coerce.date({ message: "Tanggal mulai tidak valid" }),
  endDate: z.coerce.date({ message: "Tanggal selesai tidak valid" }),
  status: z.enum(TASK_STATUSES).default("BACKLOG"),
});

export const createTaskSchema = taskBaseSchema.refine(
  (d) => d.endDate >= d.startDate,
  {
    message: "Tanggal selesai tugas harus >= tanggal mulai",
    path: ["endDate"],
  }
);

export const updateTaskSchema = taskBaseSchema
  .extend({
    id: z.string().min(1),
  })
  .refine((d) => d.endDate >= d.startDate, {
    message: "Tanggal selesai tugas harus >= tanggal mulai",
    path: ["endDate"],
  });

export const moveKanbanTaskSchema = z.object({
  projectId: z.string().min(1),
  taskId: z.string().min(1),
  targetStatus: z.enum(TASK_STATUSES),
  kanbanOrder: z.coerce.number().int().min(0).default(0),
});

export const updateTaskProgressSchema = z.object({
  projectId: z.string().min(1),
  taskId: z.string().min(1),
  weekId: z.string().optional().nullable().transform((v) => v || null),
  progressPct: z.coerce
    .number()
    .int()
    .min(0, "Progres minimal 0%")
    .max(100, "Progres maksimal 100%"),
  note: z.string().trim().max(400).optional().nullable().transform((v) => v || null),
});

export const reviewTaskSchema = z.object({
  projectId: z.string().min(1),
  taskId: z.string().min(1),
  decision: z.enum(["APPROVE", "REVISE"]),
  note: z.string().trim().max(400).optional().nullable().transform((v) => v || null),
});

export const upsertPermitSchema = z.object({
  id: z.string().optional().nullable(),
  projectId: z.string().min(1),
  type: z.enum(PERMIT_TYPES),
  title: z.string().trim().min(2, "Judul izin wajib diisi").max(150),
  status: z.enum(PERMIT_STATUSES),
  validUntil: optionalDate,
  notes: z.string().trim().max(300).optional().nullable().transform((v) => v || null),
});

export const createShiftLogSchema = z.object({
  projectId: z.string().min(1),
  shiftDate: z.coerce.date({ message: "Tanggal shift tidak valid" }),
  shiftType: z.enum(WORK_SHIFTS),
  manpowerCount: z.coerce.number().int().min(0, "Jumlah tukang minimal 0"),
  summary: z.string().trim().min(3, "Ringkasan pekerjaan wajib diisi").max(1000),
  blockers: z.string().trim().max(500).optional().nullable().transform((v) => v || null),
});

const importTaskRowSchema = taskBaseSchema
  .omit({ projectId: true })
  .refine((d) => d.endDate >= d.startDate, {
    message: "Tanggal selesai tugas harus >= tanggal mulai",
    path: ["endDate"],
  });

export const importTasksBatchSchema = z.object({
  projectId: z.string().min(1),
  tasks: z.array(importTaskRowSchema).min(1, "Minimal 1 baris tugas"),
});
