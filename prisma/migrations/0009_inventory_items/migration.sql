-- Add INVENTORY to DeliveryItemSource
ALTER TYPE "DeliveryItemSource" ADD VALUE IF NOT EXISTS 'INVENTORY';

-- Create InventoryCondition enum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'InventoryCondition') THEN
    CREATE TYPE "InventoryCondition" AS ENUM ('GOOD', 'DAMAGED', 'MAINTENANCE', 'LOST');
  END IF;
END$$;

-- Create inventory_items table
CREATE TABLE IF NOT EXISTS "inventory_items" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "qty" INTEGER NOT NULL DEFAULT 1,
    "condition" "InventoryCondition" NOT NULL DEFAULT 'GOOD',
    "location" TEXT,
    "note" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "inventory_items_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "inventory_items_qty_non_negative" CHECK ("qty" >= 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS "inventory_items_code_key" ON "inventory_items"("code");
CREATE INDEX IF NOT EXISTS "inventory_items_condition_is_active_idx" ON "inventory_items"("condition", "is_active");

-- Link delivery_items to inventory_items
ALTER TABLE "delivery_items"
  ADD COLUMN IF NOT EXISTS "inventory_item_id" TEXT;

CREATE INDEX IF NOT EXISTS "delivery_items_inventory_item_id_idx" ON "delivery_items"("inventory_item_id");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'delivery_items_inventory_item_id_fkey'
  ) THEN
    ALTER TABLE "delivery_items"
      ADD CONSTRAINT "delivery_items_inventory_item_id_fkey"
      FOREIGN KEY ("inventory_item_id") REFERENCES "inventory_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END$$;

-- Seed ParamGroup KATEGORI_INVENTARIS
INSERT INTO "param_groups" ("id", "code", "name", "description", "is_active", "created_at", "updated_at")
VALUES (
  'pg_kategori_inventaris',
  'KATEGORI_INVENTARIS',
  'Kategori Inventaris Alat Kerja',
  'Kategori pengelompokan alat kerja & aset operasional proyek',
  true,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
)
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "params" ("id", "group_id", "code", "label", "sort_order", "is_active", "created_at", "updated_at")
SELECT v.id, g.id, v.code, v.label, v.sort_order, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "param_groups" g
CROSS JOIN (
  VALUES
    ('prm_inv_ukur', 'ALAT_UKUR', 'Alat Ukur', 1),
    ('prm_inv_power', 'POWER_TOOLS', 'Power Tools', 2),
    ('prm_inv_hand', 'ALAT_TANGAN', 'Alat Tangan', 3),
    ('prm_inv_k3', 'ALAT_K3', 'Alat Keselamatan (K3)', 4),
    ('prm_inv_tangga', 'TANGGA_SCAFFOLDING', 'Tangga & Scaffolding', 5)
) AS v(id, code, label, sort_order)
WHERE g."code" = 'KATEGORI_INVENTARIS'
ON CONFLICT ("group_id", "code") DO NOTHING;
