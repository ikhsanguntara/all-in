export const USER_ROLES = [
  "ADMIN",
  "OWNER",
  "PM",
  "SUPERVISOR",
  "WAREHOUSE",
  "PURCHASING",
  "WORKSHOP",
] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Admin",
  OWNER: "Owner",
  PM: "Project Manager",
  SUPERVISOR: "Supervisor",
  WAREHOUSE: "Gudang",
  PURCHASING: "Purchasing",
  WORKSHOP: "Workshop",
};

export const ADMIN_ROLES: readonly UserRole[] = ["ADMIN", "OWNER"];
export const MANAGER_ROLES: readonly UserRole[] = ["ADMIN", "OWNER", "PM"];
export const WAREHOUSE_ROLES: readonly UserRole[] = [
  "ADMIN",
  "OWNER",
  "PM",
  "WAREHOUSE",
  "PURCHASING",
];
export const WORKSHOP_ROLES: readonly UserRole[] = [
  "ADMIN",
  "OWNER",
  "PM",
  "WORKSHOP",
];
export const FIELD_ROLES: readonly UserRole[] = [
  "ADMIN",
  "OWNER",
  "PM",
  "SUPERVISOR",
];

export const PROJECT_STATUSES = [
  "PLANNED",
  "ACTIVE",
  "DELAYED",
  "COMPLETED",
  "MAINTENANCE",
  "ARCHIVED",
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  PLANNED: "Direncanakan",
  ACTIVE: "Aktif",
  DELAYED: "Terlambat",
  COMPLETED: "Selesai",
  MAINTENANCE: "Retensi / Maintenance",
  ARCHIVED: "Diarsipkan",
};

export const WORK_SHIFTS = ["NIGHT", "DAY"] as const;
export type WorkShift = (typeof WORK_SHIFTS)[number];

export const WORK_SHIFT_LABELS: Record<WorkShift, string> = {
  NIGHT: "Shift Malam",
  DAY: "Shift Siang",
};

export const PROJECT_MEMBER_ROLES = [
  "PM",
  "SUPERVISOR",
  "FOREMAN",
  "VIEWER",
] as const;
export type ProjectMemberRole = (typeof PROJECT_MEMBER_ROLES)[number];

export const PROJECT_MEMBER_ROLE_LABELS: Record<ProjectMemberRole, string> = {
  PM: "Project Manager",
  SUPERVISOR: "Supervisor",
  FOREMAN: "Mandor",
  VIEWER: "Viewer",
};

export const PERMIT_TYPES = [
  "WORK_PERMIT",
  "LOADING_GATE_PASS",
  "K3_INSURANCE",
  "FITOUT_DEPOSIT",
  "HOARDING",
  "TESTCOM_MEP",
  "AS_BUILT",
  "DEEP_CLEANING",
  "OTHER",
] as const;
export type PermitType = (typeof PERMIT_TYPES)[number];

export const PERMIT_TYPE_LABELS: Record<PermitType, string> = {
  WORK_PERMIT: "Izin Kerja Malam",
  LOADING_GATE_PASS: "Izin Loading / Gate Pass",
  K3_INSURANCE: "K3 & Asuransi",
  FITOUT_DEPOSIT: "Fit-Out Deposit",
  HOARDING: "Hoarding / Penutup Unit",
  TESTCOM_MEP: "Testcom MEP",
  AS_BUILT: "As-Built Drawing",
  DEEP_CLEANING: "Deep Cleaning",
  OTHER: "Lainnya",
};

export const PERMIT_STATUSES = [
  "PENDING",
  "SUBMITTED",
  "APPROVED",
  "EXPIRED",
] as const;
export type PermitStatus = (typeof PERMIT_STATUSES)[number];

export const PERMIT_STATUS_LABELS: Record<PermitStatus, string> = {
  PENDING: "Belum Diajukan",
  SUBMITTED: "Diajukan",
  APPROVED: "Disetujui",
  EXPIRED: "Kedaluwarsa",
};

export const TASK_STATUSES = [
  "BACKLOG",
  "TODO",
  "IN_PROGRESS",
  "REVIEW",
  "DONE",
  "HOLD",
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  BACKLOG: "Backlog",
  TODO: "To-Do",
  IN_PROGRESS: "In Progress",
  REVIEW: "Review",
  DONE: "Done",
  HOLD: "Hold",
};

export const KANBAN_COLUMNS = [
  { status: "BACKLOG", label: "Backlog" },
  { status: "TODO", label: "To-Do" },
  { status: "IN_PROGRESS", label: "In Progress" },
  { status: "REVIEW", label: "Review" },
  { status: "DONE", label: "Done" },
] as const;

export const TASK_ORIGINS = ["BASE", "VO"] as const;
export type TaskOrigin = (typeof TASK_ORIGINS)[number];

export const TASK_ORIGIN_LABELS: Record<TaskOrigin, string> = {
  BASE: "Kontrak Awal",
  VO: "Variation Order (VO)",
};

export const SUPPLY_BY_OPTIONS = ["CONTRACTOR", "OWNER_SBO", "SUBCON"] as const;
export type SupplyBy = (typeof SUPPLY_BY_OPTIONS)[number];

export const SUPPLY_BY_LABELS: Record<SupplyBy, string> = {
  CONTRACTOR: "Kontraktor",
  OWNER_SBO: "Owner / Brand (SBO)",
  SUBCON: "Subkon",
};

export const DELIVERY_STATUSES = [
  "REQUESTED",
  "READY",
  "SHIPPED",
  "RECEIVED",
  "CANCELLED",
] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  REQUESTED: "Diminta",
  READY: "Siap Kirim",
  SHIPPED: "Dikirim",
  RECEIVED: "Diterima",
  CANCELLED: "Dibatalkan",
};

export const DELIVERY_ITEM_CONDITIONS = ["OK", "DAMAGED", "PARTIAL"] as const;
export type DeliveryItemCondition = (typeof DELIVERY_ITEM_CONDITIONS)[number];

export const DELIVERY_ITEM_CONDITION_LABELS: Record<
  DeliveryItemCondition,
  string
> = {
  OK: "Baik / Lengkap",
  DAMAGED: "Rusak",
  PARTIAL: "Kurang / Sebagian",
};

export const GATE_PASS_STATUSES = [
  "NOT_NEEDED",
  "REQUESTED",
  "APPROVED",
] as const;
export type GatePassStatus = (typeof GATE_PASS_STATUSES)[number];

export const GATE_PASS_STATUS_LABELS: Record<GatePassStatus, string> = {
  NOT_NEEDED: "Tidak Perlu",
  REQUESTED: "Diajukan",
  APPROVED: "Disetujui",
};

export const STOCK_MOVEMENT_SCOPES = ["CENTRAL", "PROJECT_SITE"] as const;
export type StockMovementScope = (typeof STOCK_MOVEMENT_SCOPES)[number];

export const STOCK_MOVEMENT_TYPES = ["IN", "OUT", "ADJUST"] as const;
export type StockMovementType = (typeof STOCK_MOVEMENT_TYPES)[number];

export const STOCK_MOVEMENT_TYPE_LABELS: Record<StockMovementType, string> = {
  IN: "Masuk",
  OUT: "Keluar",
  ADJUST: "Penyesuaian",
};

export const ATTACHMENT_ENTITY_TYPES = [
  "DELIVERY_DOC",
  "DELIVERY_ITEM",
  "TASK_PROGRESS",
  "PERMIT_DOC",
  "WORKSHOP_ITEM",
] as const;
export type AttachmentEntityType = (typeof ATTACHMENT_ENTITY_TYPES)[number];

export const WORKSHOP_ITEM_STATUSES = [
  "SHOP_DRAWING",
  "IN_PRODUCTION",
  "FINISHING",
  "QC_WORKSHOP",
  "REVISION",
  "READY_TO_SHIP",
  "SHIPPED",
] as const;
export type WorkshopItemStatus = (typeof WORKSHOP_ITEM_STATUSES)[number];

export const WORKSHOP_ITEM_STATUS_LABELS: Record<WorkshopItemStatus, string> = {
  SHOP_DRAWING: "Shop Drawing",
  IN_PRODUCTION: "Produksi",
  FINISHING: "Finishing",
  QC_WORKSHOP: "Menunggu Validasi PM",
  REVISION: "Revisi Workshop",
  READY_TO_SHIP: "Siap Kirim",
  SHIPPED: "Sudah Dikirim",
};

export const ATTACHMENT_STAGES = [
  "DISPATCH",
  "RECEIPT",
  "BEFORE",
  "PROGRESS",
  "AFTER",
  "ISSUE",
  "SAMPLE",
  "PERMIT",
] as const;
export type AttachmentStage = (typeof ATTACHMENT_STAGES)[number];

export const ATTACHMENT_STAGE_LABELS: Record<AttachmentStage, string> = {
  DISPATCH: "Barang Dikirim",
  RECEIPT: "Barang Diterima",
  BEFORE: "Before",
  PROGRESS: "Progress",
  AFTER: "After",
  ISSUE: "Kendala / Issue",
  SAMPLE: "Sampel Material",
  PERMIT: "Dokumen Izin",
};

export const SESSION_COOKIE_NAME = "aio_session";
export const DELIVERY_CODE_PREFIX = "SJ-AI";
export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_FORMATS = ["jpeg", "png", "webp"] as const;
export const MAX_IMAGE_DIMENSION_PX = 1600;
