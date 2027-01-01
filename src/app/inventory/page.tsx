import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  InventoryPanel,
  type InventoryRow,
} from "@/components/inventory/InventoryPanel";
import { requirePageRole } from "@/lib/auth";
import { WAREHOUSE_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { getActiveParamsByGroup } from "@/lib/params";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  const session = await requirePageRole(WAREHOUSE_ROLES);

  let rows: InventoryRow[] | null = null;
  let categoryOptions: string[] = [];
  let unitOptions: string[] = [];
  let loadError: string | null = null;

  try {
    const db = getDb();
    const [items, categoryParams, unitParams] = await Promise.all([
      db.inventoryItem.findMany({
        orderBy: [{ isActive: "desc" }, { code: "asc" }],
        select: {
          id: true,
          code: true,
          name: true,
          category: true,
          unit: true,
          qty: true,
          condition: true,
          location: true,
          note: true,
          isActive: true,
        },
      }),
      getActiveParamsByGroup("KATEGORI_INVENTARIS"),
      getActiveParamsByGroup("UNIT_SATUAN"),
    ]);

    categoryOptions = categoryParams.map((p) => p.label);
    unitOptions = unitParams.map((p) => p.label);
    rows = items;
  } catch (error) {
    console.error("[inventory] Gagal memuat inventaris alat:", error);
    loadError = "Gagal memuat data inventaris dari database.";
  }

  return (
    <AppShell user={session.user}>
      {loadError || !rows ? (
        <div className="rounded-xl border border-red-200 bg-red-500/10 p-6 text-center">
          <AlertTriangle className="mx-auto mb-2 h-6 w-6 text-red-600" />
          <p className="text-sm font-medium text-red-600">
            {loadError ?? "Gagal memuat data."}
          </p>
          <Link
            href="/inventory"
            className="mt-4 inline-block rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white"
          >
            Coba Lagi
          </Link>
        </div>
      ) : (
        <InventoryPanel
          items={rows}
          categoryOptions={categoryOptions}
          unitOptions={unitOptions}
        />
      )}
    </AppShell>
  );
}
