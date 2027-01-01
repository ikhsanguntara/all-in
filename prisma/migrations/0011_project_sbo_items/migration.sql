-- Add SBO_ITEM to AttachmentEntityType
ALTER TYPE "AttachmentEntityType" ADD VALUE IF NOT EXISTS 'SBO_ITEM';

-- Create project_sbo_items table for Supply by Owner tracking
CREATE TABLE IF NOT EXISTS "project_sbo_items" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "item_name" TEXT NOT NULL,
    "qty" DECIMAL(12,2) NOT NULL,
    "unit" TEXT NOT NULL,
    "client_do_number" TEXT,
    "received_date" TIMESTAMP(3),
    "condition" "DeliveryItemCondition" NOT NULL DEFAULT 'OK',
    "note" TEXT,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_sbo_items_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "project_sbo_items_qty_positive" CHECK ("qty" > 0)
);

CREATE INDEX IF NOT EXISTS "project_sbo_items_project_id_created_at_idx"
  ON "project_sbo_items"("project_id", "created_at");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'project_sbo_items_project_id_fkey'
  ) THEN
    ALTER TABLE "project_sbo_items"
      ADD CONSTRAINT "project_sbo_items_project_id_fkey"
      FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'project_sbo_items_created_by_id_fkey'
  ) THEN
    ALTER TABLE "project_sbo_items"
      ADD CONSTRAINT "project_sbo_items_created_by_id_fkey"
      FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END$$;
