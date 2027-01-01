-- AlterTable
ALTER TABLE "project_sbo_items"
  ADD COLUMN IF NOT EXISTS "received_qty" DECIMAL(12,2) NOT NULL DEFAULT 0;

-- Backfill existing received items that are already marked OK with a receivedDate
UPDATE "project_sbo_items"
SET "received_qty" = "qty"
WHERE "received_date" IS NOT NULL
  AND "condition" = 'OK'
  AND "received_qty" = 0;
