-- Add PM Flow 1 statuses to ProjectStatus
ALTER TYPE "ProjectStatus" ADD VALUE IF NOT EXISTS 'TENDER';
ALTER TYPE "ProjectStatus" ADD VALUE IF NOT EXISTS 'HOLD';
ALTER TYPE "ProjectStatus" ADD VALUE IF NOT EXISTS 'CANCELLED';

-- Create AcType enum for existing unit MEP data
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'AcType') THEN
    CREATE TYPE "AcType" AS ENUM ('FCU', 'AHU');
  END IF;
END$$;

-- Add existing unit MEP fields to projects
ALTER TABLE "projects"
  ADD COLUMN IF NOT EXISTS "smoke_detector_count" INTEGER,
  ADD COLUMN IF NOT EXISTS "sprinkler_count" INTEGER,
  ADD COLUMN IF NOT EXISTS "ac_type" "AcType",
  ADD COLUMN IF NOT EXISTS "existing_power" TEXT;

-- Ensure NEW_STORE option exists under TIPE_PROYEK parameter group
INSERT INTO "params" ("id", "group_id", "code", "label", "sort_order", "is_active", "created_at", "updated_at")
SELECT
  'prm_tipe_new_store',
  g."id",
  'NEW_STORE',
  'New Store',
  0,
  true,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM "param_groups" g
WHERE g."code" = 'TIPE_PROYEK'
ON CONFLICT ("group_id", "code") DO NOTHING;
