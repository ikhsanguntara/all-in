-- Create enums for Preparing Material (Material List PM & Propose SPV)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'MaterialOrderStatus') THEN
    CREATE TYPE "MaterialOrderStatus" AS ENUM ('NEED_ORDER', 'ORDERED', 'PARTIAL', 'READY_SITE');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'MaterialRequestType') THEN
    CREATE TYPE "MaterialRequestType" AS ENUM ('MATERIAL', 'TOOL');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'MaterialRequestStatus') THEN
    CREATE TYPE "MaterialRequestStatus" AS ENUM ('PROPOSED', 'APPROVED', 'REJECTED');
  END IF;
END$$;

-- Create project_material_specs table
CREATE TABLE IF NOT EXISTS "project_material_specs" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "item_name" TEXT NOT NULL,
    "specification" TEXT NOT NULL,
    "qty" DECIMAL(12,2),
    "unit" TEXT,
    "order_status" "MaterialOrderStatus" NOT NULL DEFAULT 'NEED_ORDER',
    "note" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_material_specs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "project_material_specs_project_id_sort_order_idx"
  ON "project_material_specs"("project_id", "sort_order");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'project_material_specs_project_id_fkey'
  ) THEN
    ALTER TABLE "project_material_specs"
      ADD CONSTRAINT "project_material_specs_project_id_fkey"
      FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END$$;

-- Create project_material_requests table
CREATE TABLE IF NOT EXISTS "project_material_requests" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "request_type" "MaterialRequestType" NOT NULL DEFAULT 'MATERIAL',
    "inventory_item_id" TEXT,
    "item_name" TEXT NOT NULL,
    "qty" DECIMAL(12,2) NOT NULL,
    "unit" TEXT NOT NULL,
    "note" TEXT,
    "status" "MaterialRequestStatus" NOT NULL DEFAULT 'PROPOSED',
    "requested_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_material_requests_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "project_material_requests_qty_positive" CHECK ("qty" > 0)
);

CREATE INDEX IF NOT EXISTS "project_material_requests_project_id_category_idx"
  ON "project_material_requests"("project_id", "category");
CREATE INDEX IF NOT EXISTS "project_material_requests_inventory_item_id_idx"
  ON "project_material_requests"("inventory_item_id");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'project_material_requests_project_id_fkey'
  ) THEN
    ALTER TABLE "project_material_requests"
      ADD CONSTRAINT "project_material_requests_project_id_fkey"
      FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'project_material_requests_inventory_item_id_fkey'
  ) THEN
    ALTER TABLE "project_material_requests"
      ADD CONSTRAINT "project_material_requests_inventory_item_id_fkey"
      FOREIGN KEY ("inventory_item_id") REFERENCES "inventory_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'project_material_requests_requested_by_id_fkey'
  ) THEN
    ALTER TABLE "project_material_requests"
      ADD CONSTRAINT "project_material_requests_requested_by_id_fkey"
      FOREIGN KEY ("requested_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END$$;

-- Seed ParamGroup KATEGORI_KEBUTUHAN_MATERIAL
INSERT INTO "param_groups" ("id", "code", "name", "description", "is_active", "created_at", "updated_at")
VALUES (
  'pg_kategori_kebutuhan_material',
  'KATEGORI_KEBUTUHAN_MATERIAL',
  'Kategori Kebutuhan Material & Alat',
  'Kategori pengelompokan daftar kebutuhan bahan & alat kerja SPV',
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
    ('prm_req_partisi', 'PARTISI', 'Partisi', 1),
    ('prm_req_plafond', 'PLAFOND', 'Plafond', 2),
    ('prm_req_mep', 'MEP_KABEL', 'MEP / Kabel', 3),
    ('prm_req_finishing', 'FINISHING', 'Finishing', 4),
    ('prm_req_alat', 'ALAT_KERJA', 'Alat Kerja', 5)
) AS v(id, code, label, sort_order)
WHERE g."code" = 'KATEGORI_KEBUTUHAN_MATERIAL'
ON CONFLICT ("group_id", "code") DO NOTHING;
