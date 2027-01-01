-- Create ProjectExistingItem table for dynamic per-item MEP existing unit data
CREATE TABLE IF NOT EXISTS "project_existing_items" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "item_type" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "note" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_existing_items_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "project_existing_items_project_id_sort_order_idx"
  ON "project_existing_items"("project_id", "sort_order");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'project_existing_items_project_id_fkey'
  ) THEN
    ALTER TABLE "project_existing_items"
      ADD CONSTRAINT "project_existing_items_project_id_fkey"
      FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END$$;

-- Seed ParamGroup DATA_EKSISTING_MEP and default items
INSERT INTO "param_groups" ("id", "code", "name", "description", "is_active", "created_at", "updated_at")
VALUES (
  'pg_data_eksisting_mep',
  'DATA_EKSISTING_MEP',
  'Data Eksisting Unit (MEP)',
  'Daftar jenis item kondisi eksisting unit mall sebelum fit-out/renovasi',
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
    ('prm_mep_smoke_detector', 'SMOKE_DETECTOR', 'Smoke Detector', 1),
    ('prm_mep_sprinkler', 'SPRINKLER', 'Sprinkler', 2),
    ('prm_mep_ac_fcu', 'AC_FCU', 'AC - FCU', 3),
    ('prm_mep_ac_ahu', 'AC_AHU', 'AC - AHU', 4),
    ('prm_mep_daya_eksisting', 'DAYA_EKSISTING', 'Daya Eksisting', 5)
) AS v(id, code, label, sort_order)
WHERE g."code" = 'DATA_EKSISTING_MEP'
ON CONFLICT ("group_id", "code") DO NOTHING;
