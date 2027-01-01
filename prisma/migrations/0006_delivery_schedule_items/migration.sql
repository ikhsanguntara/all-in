-- CreateEnum
CREATE TYPE "DeliveryItemSource" AS ENUM ('WORKSHOP', 'MATERIAL', 'CUSTOM');

-- CreateEnum
CREATE TYPE "DeliveryDispatchStatus" AS ENUM ('PLANNED', 'LOADED', 'NOT_LOADED');

-- AlterTable
ALTER TABLE "delivery_items"
  ALTER COLUMN "material_id" DROP NOT NULL,
  ADD COLUMN "source_type" "DeliveryItemSource" NOT NULL DEFAULT 'MATERIAL',
  ADD COLUMN "workshop_item_id" TEXT,
  ADD COLUMN "item_code" TEXT,
  ADD COLUMN "item_name" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "item_unit" TEXT NOT NULL DEFAULT 'pcs',
  ADD COLUMN "loaded_qty" DECIMAL(12, 2),
  ADD COLUMN "dispatch_status" "DeliveryDispatchStatus" NOT NULL DEFAULT 'PLANNED',
  ADD COLUMN "dispatch_note" TEXT;

-- Backfill existing rows from materials
UPDATE "delivery_items" di
SET "item_code" = m."sku",
    "item_name" = m."name",
    "item_unit" = m."unit"
FROM "materials" m
WHERE di."material_id" = m."id"
  AND (di."item_name" = '' OR di."item_name" IS NULL);

-- CreateIndex
CREATE INDEX "delivery_items_workshop_item_id_idx" ON "delivery_items"("workshop_item_id");

-- AddForeignKey
ALTER TABLE "delivery_items" ADD CONSTRAINT "delivery_items_workshop_item_id_fkey" FOREIGN KEY ("workshop_item_id") REFERENCES "workshop_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;
