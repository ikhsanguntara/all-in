CREATE TABLE IF NOT EXISTS "param_groups" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "param_groups_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "param_groups_code_key" ON "param_groups"("code");

CREATE TABLE IF NOT EXISTS "params" (
    "id" TEXT NOT NULL,
    "group_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "params_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "params_group_id_code_key" ON "params"("group_id", "code");
CREATE INDEX IF NOT EXISTS "params_group_id_is_active_sort_order_idx" ON "params"("group_id", "is_active", "sort_order");

ALTER TABLE "params"
  ADD CONSTRAINT "params_group_id_fkey"
  FOREIGN KEY ("group_id") REFERENCES "param_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;
