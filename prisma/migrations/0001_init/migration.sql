-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('OWNER', 'WAREHOUSE', 'SUPERVISOR');

-- CreateEnum
CREATE TYPE "ProjectStatus" AS ENUM ('PLANNED', 'ACTIVE', 'DELAYED', 'COMPLETED', 'MAINTENANCE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "WorkShift" AS ENUM ('NIGHT', 'DAY');

-- CreateEnum
CREATE TYPE "ProjectMemberRole" AS ENUM ('PM', 'SUPERVISOR', 'FOREMAN', 'VIEWER');

-- CreateEnum
CREATE TYPE "PermitType" AS ENUM ('WORK_PERMIT', 'LOADING_GATE_PASS', 'K3_INSURANCE', 'FITOUT_DEPOSIT', 'HOARDING', 'TESTCOM_MEP', 'AS_BUILT', 'DEEP_CLEANING', 'OTHER');

-- CreateEnum
CREATE TYPE "PermitStatus" AS ENUM ('PENDING', 'SUBMITTED', 'APPROVED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('BACKLOG', 'TODO', 'IN_PROGRESS', 'REVIEW', 'DONE', 'HOLD');

-- CreateEnum
CREATE TYPE "TaskOrigin" AS ENUM ('BASE', 'VO');

-- CreateEnum
CREATE TYPE "SupplyBy" AS ENUM ('CONTRACTOR', 'OWNER_SBO', 'SUBCON');

-- CreateEnum
CREATE TYPE "DeliveryStatus" AS ENUM ('REQUESTED', 'READY', 'SHIPPED', 'RECEIVED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "DeliveryItemCondition" AS ENUM ('OK', 'DAMAGED', 'PARTIAL');

-- CreateEnum
CREATE TYPE "GatePassStatus" AS ENUM ('NOT_NEEDED', 'REQUESTED', 'APPROVED');

-- CreateEnum
CREATE TYPE "StockMovementScope" AS ENUM ('CENTRAL', 'PROJECT_SITE');

-- CreateEnum
CREATE TYPE "StockMovementType" AS ENUM ('IN', 'OUT', 'ADJUST');

-- CreateEnum
CREATE TYPE "AttachmentEntityType" AS ENUM ('DELIVERY_DOC', 'DELIVERY_ITEM', 'TASK_PROGRESS', 'PERMIT_DOC');

-- CreateEnum
CREATE TYPE "AttachmentStage" AS ENUM ('DISPATCH', 'RECEIPT', 'BEFORE', 'PROGRESS', 'AFTER', 'ISSUE', 'SAMPLE', 'PERMIT');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "projects" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "mall_name" TEXT NOT NULL,
    "unit_code" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "client" TEXT NOT NULL,
    "contractor" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "project_type" TEXT NOT NULL,
    "work_shift" "WorkShift" NOT NULL DEFAULT 'NIGHT',
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3) NOT NULL,
    "target_opening_date" TIMESTAMP(3),
    "retention_end_date" TIMESTAMP(3),
    "status" "ProjectStatus" NOT NULL DEFAULT 'PLANNED',
    "require_review_before_done" BOOLEAN NOT NULL DEFAULT true,
    "require_photo_per_delivery_item" BOOLEAN NOT NULL DEFAULT true,
    "require_after_photo_to_complete" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_members" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "project_role" "ProjectMemberRole" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_permits" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "type" "PermitType" NOT NULL,
    "title" TEXT NOT NULL,
    "status" "PermitStatus" NOT NULL DEFAULT 'PENDING',
    "valid_until" TIMESTAMP(3),
    "notes" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_permits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_shift_logs" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "shift_date" TIMESTAMP(3) NOT NULL,
    "shift_type" "WorkShift" NOT NULL,
    "manpower_count" INTEGER NOT NULL,
    "manpower_breakdown" JSONB,
    "summary" TEXT NOT NULL,
    "blockers" TEXT,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_shift_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_weeks" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "week_number" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_weeks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "materials" (
    "id" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "central_stock_qty" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "min_stock" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "materials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_materials" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "material_id" TEXT NOT NULL,
    "site_stock_qty" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "min_stock" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_materials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_movements" (
    "id" TEXT NOT NULL,
    "project_id" TEXT,
    "material_id" TEXT NOT NULL,
    "delivery_id" TEXT,
    "scope" "StockMovementScope" NOT NULL,
    "type" "StockMovementType" NOT NULL,
    "qty" DECIMAL(12,2) NOT NULL,
    "stock_after" DECIMAL(12,2) NOT NULL,
    "reference_note" TEXT,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_movements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deliveries" (
    "id" TEXT NOT NULL,
    "delivery_code" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "status" "DeliveryStatus" NOT NULL DEFAULT 'REQUESTED',
    "scheduled_date" TIMESTAMP(3) NOT NULL,
    "loading_slot" TEXT,
    "driver_name" TEXT,
    "vehicle_plate" TEXT,
    "gate_pass_status" "GatePassStatus" NOT NULL DEFAULT 'NOT_NEEDED',
    "shipped_at" TIMESTAMP(3),
    "received_at" TIMESTAMP(3),
    "notes" TEXT,
    "created_by_id" TEXT NOT NULL,
    "received_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "deliveries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "delivery_items" (
    "id" TEXT NOT NULL,
    "delivery_id" TEXT NOT NULL,
    "material_id" TEXT NOT NULL,
    "supply_by" "SupplyBy" NOT NULL DEFAULT 'CONTRACTOR',
    "qty" DECIMAL(12,2) NOT NULL,
    "received_qty" DECIMAL(12,2),
    "condition" "DeliveryItemCondition",
    "note" TEXT,

    CONSTRAINT "delivery_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workers" (
    "id" TEXT NOT NULL,
    "project_id" TEXT,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "specialty" TEXT NOT NULL,
    "user_id" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "workers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_tasks" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "worker_id" TEXT,
    "order_no" INTEGER NOT NULL,
    "category_code" TEXT,
    "category_name" TEXT NOT NULL,
    "category_sort_index" INTEGER NOT NULL,
    "sub_category_name" TEXT,
    "origin" "TaskOrigin" NOT NULL DEFAULT 'BASE',
    "supply_by" "SupplyBy" NOT NULL DEFAULT 'CONTRACTOR',
    "target_arrival_date" TIMESTAMP(3),
    "title" TEXT NOT NULL,
    "notes" TEXT,
    "volume" DECIMAL(12,2),
    "unit" TEXT,
    "weight" DECIMAL(6,2),
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3) NOT NULL,
    "status" "TaskStatus" NOT NULL DEFAULT 'BACKLOG',
    "kanban_order" INTEGER NOT NULL DEFAULT 0,
    "progress_pct" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "task_weekly_plans" (
    "id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "week_id" TEXT NOT NULL,
    "planned_weight" DECIMAL(6,2) NOT NULL,

    CONSTRAINT "task_weekly_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "task_progress_logs" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "week_id" TEXT,
    "progress_pct" INTEGER NOT NULL,
    "actual_weight" DECIMAL(6,2),
    "note" TEXT,
    "updated_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "task_progress_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attachments" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "entity_type" "AttachmentEntityType" NOT NULL,
    "entity_id" TEXT NOT NULL,
    "stage" "AttachmentStage" NOT NULL,
    "is_client_visible" BOOLEAN NOT NULL DEFAULT false,
    "storage_path" TEXT NOT NULL,
    "original_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "caption" TEXT,
    "uploaded_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attachments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "project_id" TEXT,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "old_value" JSONB,
    "new_value" JSONB,
    "user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");

-- CreateIndex
CREATE INDEX "projects_status_idx" ON "projects"("status");

-- CreateIndex
CREATE INDEX "project_members_user_id_idx" ON "project_members"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "project_members_project_id_user_id_key" ON "project_members"("project_id", "user_id");

-- CreateIndex
CREATE INDEX "project_permits_project_id_idx" ON "project_permits"("project_id");

-- CreateIndex
CREATE INDEX "daily_shift_logs_project_id_shift_date_idx" ON "daily_shift_logs"("project_id", "shift_date");

-- CreateIndex
CREATE UNIQUE INDEX "project_weeks_project_id_week_number_key" ON "project_weeks"("project_id", "week_number");

-- CreateIndex
CREATE UNIQUE INDEX "materials_sku_key" ON "materials"("sku");

-- CreateIndex
CREATE INDEX "project_materials_project_id_idx" ON "project_materials"("project_id");

-- CreateIndex
CREATE UNIQUE INDEX "project_materials_project_id_material_id_key" ON "project_materials"("project_id", "material_id");

-- CreateIndex
CREATE INDEX "stock_movements_project_id_created_at_idx" ON "stock_movements"("project_id", "created_at");

-- CreateIndex
CREATE INDEX "stock_movements_material_id_created_at_idx" ON "stock_movements"("material_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "deliveries_delivery_code_key" ON "deliveries"("delivery_code");

-- CreateIndex
CREATE INDEX "deliveries_project_id_status_idx" ON "deliveries"("project_id", "status");

-- CreateIndex
CREATE INDEX "deliveries_project_id_scheduled_date_idx" ON "deliveries"("project_id", "scheduled_date");

-- CreateIndex
CREATE INDEX "delivery_items_delivery_id_idx" ON "delivery_items"("delivery_id");

-- CreateIndex
CREATE INDEX "workers_project_id_idx" ON "workers"("project_id");

-- CreateIndex
CREATE INDEX "project_tasks_project_id_category_sort_index_order_no_idx" ON "project_tasks"("project_id", "category_sort_index", "order_no");

-- CreateIndex
CREATE INDEX "project_tasks_project_id_status_idx" ON "project_tasks"("project_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "task_weekly_plans_task_id_week_id_key" ON "task_weekly_plans"("task_id", "week_id");

-- CreateIndex
CREATE INDEX "task_progress_logs_project_id_created_at_idx" ON "task_progress_logs"("project_id", "created_at");

-- CreateIndex
CREATE INDEX "task_progress_logs_task_id_created_at_idx" ON "task_progress_logs"("task_id", "created_at");

-- CreateIndex
CREATE INDEX "attachments_project_id_entity_type_entity_id_idx" ON "attachments"("project_id", "entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "attachments_project_id_stage_idx" ON "attachments"("project_id", "stage");

-- CreateIndex
CREATE INDEX "audit_logs_project_id_created_at_idx" ON "audit_logs"("project_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_members" ADD CONSTRAINT "project_members_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_members" ADD CONSTRAINT "project_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_permits" ADD CONSTRAINT "project_permits_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_shift_logs" ADD CONSTRAINT "daily_shift_logs_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_shift_logs" ADD CONSTRAINT "daily_shift_logs_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_weeks" ADD CONSTRAINT "project_weeks_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_materials" ADD CONSTRAINT "project_materials_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_materials" ADD CONSTRAINT "project_materials_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "materials"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "materials"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_delivery_id_fkey" FOREIGN KEY ("delivery_id") REFERENCES "deliveries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_received_by_id_fkey" FOREIGN KEY ("received_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_items" ADD CONSTRAINT "delivery_items_delivery_id_fkey" FOREIGN KEY ("delivery_id") REFERENCES "deliveries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_items" ADD CONSTRAINT "delivery_items_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "materials"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workers" ADD CONSTRAINT "workers_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workers" ADD CONSTRAINT "workers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_tasks" ADD CONSTRAINT "project_tasks_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_tasks" ADD CONSTRAINT "project_tasks_worker_id_fkey" FOREIGN KEY ("worker_id") REFERENCES "workers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_weekly_plans" ADD CONSTRAINT "task_weekly_plans_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "project_tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_weekly_plans" ADD CONSTRAINT "task_weekly_plans_week_id_fkey" FOREIGN KEY ("week_id") REFERENCES "project_weeks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_progress_logs" ADD CONSTRAINT "task_progress_logs_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_progress_logs" ADD CONSTRAINT "task_progress_logs_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "project_tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_progress_logs" ADD CONSTRAINT "task_progress_logs_week_id_fkey" FOREIGN KEY ("week_id") REFERENCES "project_weeks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_progress_logs" ADD CONSTRAINT "task_progress_logs_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Check constraints untuk mencegah stok minus
ALTER TABLE "materials" ADD CONSTRAINT "materials_central_stock_qty_check" CHECK ("central_stock_qty" >= 0);
ALTER TABLE "project_materials" ADD CONSTRAINT "project_materials_site_stock_qty_check" CHECK ("site_stock_qty" >= 0);
