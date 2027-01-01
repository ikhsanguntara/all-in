import type { Prisma, PrismaClient } from "@prisma/client";

export type AuditDbClient = PrismaClient | Prisma.TransactionClient;

export type AuditActionType =
  | "LOGIN"
  | "LOGOUT"
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "STATUS_CHANGE"
  | "PROGRESS_UPDATE"
  | "REVIEW"
  | "SHIP"
  | "RECEIVE"
  | "CANCEL"
  | "STOCK_ADJUST"
  | "IMPORT"
  | "COPY"
  | "UPLOAD"
  | "RESET_PASSWORD";

export interface RecordAuditLogInput {
  projectId?: string | null;
  entityType: string;
  entityId: string;
  action: AuditActionType | string;
  oldValue?: Prisma.InputJsonValue | null;
  newValue?: Prisma.InputJsonValue | null;
  userId: string;
}

const SENSITIVE_KEYS = new Set([
  "password",
  "passwordHash",
  "tokenHash",
  "sessionSecret",
  "value",
]);

function sanitizeAuditPayload(
  payload: Prisma.InputJsonValue | null | undefined,
  entityType?: string
): Prisma.InputJsonValue | undefined {
  if (payload === null || payload === undefined) {
    return undefined;
  }
  if (typeof payload !== "object" || Array.isArray(payload)) {
    return payload;
  }

  const cleaned: Record<string, Prisma.InputJsonValue> = {};
  for (const [key, val] of Object.entries(payload)) {
    if (key === "password" || key === "passwordHash" || key === "tokenHash") {
      continue;
    }
    if (
      entityType === "APP_SETTING" &&
      key === "value" &&
      SENSITIVE_KEYS.has(key)
    ) {
      cleaned[key] = "[REDACTED]";
      continue;
    }
    if (val !== undefined) {
      cleaned[key] = val as Prisma.InputJsonValue;
    }
  }
  return cleaned;
}

/**
 * Mencatat jejak aktivitas (audit log) ke tabel `audit_logs`.
 * Mendukung instance `PrismaClient` langsung maupun `Prisma.TransactionClient`
 * agar pencatatan tetap atomik bersama mutasi data utama.
 */
export async function recordAuditLog(
  db: AuditDbClient,
  input: RecordAuditLogInput
): Promise<void> {
  const safeOld = sanitizeAuditPayload(input.oldValue, input.entityType);
  const safeNew = sanitizeAuditPayload(input.newValue, input.entityType);

  await db.auditLog.create({
    data: {
      projectId: input.projectId ?? null,
      entityType: input.entityType,
      entityId: input.entityId,
      action: input.action,
      ...(safeOld !== undefined ? { oldValue: safeOld } : {}),
      ...(safeNew !== undefined ? { newValue: safeNew } : {}),
      userId: input.userId,
    },
  });
}

export const AUDIT_ENTITY_LABELS: Record<string, string> = {
  AUTH: "Autentikasi",
  USER: "Pengguna",
  APP_SETTING: "Pengaturan Sistem",
  PARAM_GROUP: "Grup Parameter",
  PARAM: "Parameter",
  INVENTORY_ITEM: "Inventaris Alat",
  MATERIAL: "Katalog Material",
  PROJECT: "Proyek",
  PROJECT_MEMBER: "Anggota Proyek",
  WORKER: "Tukang Proyek",
  TASK: "Tugas / BOQ",
  PERMIT: "Perizinan Mall",
  SHIFT_LOG: "Log Shift Harian",
  MATERIAL_SPEC: "Spec Material",
  MATERIAL_REQUEST: "Permintaan Material",
  CENTRAL_STOCK: "Stok Gudang Pusat",
  PROJECT_STOCK: "Stok Gudang Proyek",
  DELIVERY: "Surat Jalan",
  WORKSHOP_ITEM: "Item Workshop",
  SBO_ITEM: "Material by Owner (SBO)",
  ATTACHMENT: "Foto / Lampiran",
};

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  LOGIN: "Login",
  LOGOUT: "Logout",
  CREATE: "Tambah Data",
  UPDATE: "Ubah Data",
  DELETE: "Hapus Data",
  STATUS_CHANGE: "Ubah Status",
  PROGRESS_UPDATE: "Update Progres",
  REVIEW: "Review",
  SHIP: "Kirim Barang",
  RECEIVE: "Terima Barang",
  RETURN: "Pengembalian Alat",
  CANCEL: "Batalkan",
  STOCK_ADJUST: "Penyesuaian Stok",
  IMPORT: "Import Excel",
  COPY: "Salin Data",
  UPLOAD: "Upload Foto",
  RESET_PASSWORD: "Reset Password",
};
