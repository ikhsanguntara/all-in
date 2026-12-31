ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'WORKSHOP';
ALTER TYPE "AttachmentEntityType" ADD VALUE IF NOT EXISTS 'WORKSHOP_ITEM';

CREATE TYPE "WorkshopItemStatus" AS ENUM (
  'SHOP_DRAWING',
  'IN_PRODUCTION',
  'FINISHING',
  'QC_WORKSHOP',
  'REVISION',
  'READY_TO_SHIP',
  'SHIPPED'
);

CREATE TABLE IF NOT EXISTS "workshop_items" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "spec" TEXT NOT NULL,
    "qty" DECIMAL(12,2) NOT NULL,
    "unit" TEXT NOT NULL,
    "target_date" TIMESTAMP(3),
    "progress_pct" INTEGER NOT NULL DEFAULT 0,
    "status" "WorkshopItemStatus" NOT NULL DEFAULT 'SHOP_DRAWING',
    "pm_note" TEXT,
    "workshop_note" TEXT,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "workshop_items_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "workshop_items_project_id_status_idx" ON "workshop_items"("project_id", "status");

ALTER TABLE "workshop_items"
  ADD CONSTRAINT "workshop_items_project_id_fkey"
  FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "workshop_items"
  ADD CONSTRAINT "workshop_items_created_by_id_fkey"
  FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
