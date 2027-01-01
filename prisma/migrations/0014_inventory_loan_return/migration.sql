-- AlterTable
ALTER TABLE "delivery_items"
  ADD COLUMN IF NOT EXISTS "returned_qty" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "damaged_qty" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "lost_qty" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "return_note" TEXT,
  ADD COLUMN IF NOT EXISTS "returned_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "returned_by_id" TEXT;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'delivery_items_returned_by_id_fkey'
  ) THEN
    ALTER TABLE "delivery_items"
      ADD CONSTRAINT "delivery_items_returned_by_id_fkey"
      FOREIGN KEY ("returned_by_id") REFERENCES "users"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
