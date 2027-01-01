-- Add PT. ALL INTERIOR Material Specification columns to project_material_specs
ALTER TABLE "project_material_specs"
  ADD COLUMN IF NOT EXISTS "brand" TEXT,
  ADD COLUMN IF NOT EXISTS "code" TEXT,
  ADD COLUMN IF NOT EXISTS "location_area" TEXT,
  ADD COLUMN IF NOT EXISTS "supplier" TEXT,
  ADD COLUMN IF NOT EXISTS "pic" TEXT,
  ADD COLUMN IF NOT EXISTS "price" DECIMAL(14,2),
  ADD COLUMN IF NOT EXISTS "sample_status" TEXT;
