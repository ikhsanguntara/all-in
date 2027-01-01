import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  MaterialCatalogPanel,
  type MaterialRow,
} from "@/components/catalog/MaterialCatalogPanel";
import { requirePageRole } from "@/lib/auth";
import { WAREHOUSE_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { getActiveParamsByGroup } from "@/lib/params";

export const dynamic = "force-dynamic";

export default async function CatalogPage() {
  const session = await requirePageRole(WAREHOUSE_ROLES);

  let rows: MaterialRow[] | null = null;
  let unitOptions: string[] = [];
  let loadError: string | null = null;

  try {
    const db = getDb();
    const [materials, unitParams] = await Promise.all([
      db.material.findMany({
        orderBy: [{ isActive: "desc" }, { sku: "asc" }],
        select: {
          id: true,
          sku: true,
          name: true,
          unit: true,
          centralStockQty: true,
          minStock: true,
          isActive: true,
        },
      }),
      getActiveParamsByGroup("UNIT_SATUAN"),
    ]);

    unitOptions = unitParams.map((p) => p.label);

    rows = materials.map((m) => ({
      id: m.id,
      sku: m.sku,
      name: m.name,
      unit: m.unit,
      centralStockQty: Number(m.centralStockQty),
      minStock: Number(m.minStock),
      isActive: m.isActive,
    }));
  } catch (error) {
    console.error("[catalog] Gagal memuat katalog material:", error);
    loadError = "Gagal memuat katalog material dari database.";
  }

  return (
    <AppShell user={session.user}>
      {loadError || !rows ? (
        <div className="rounded-xl border border-red-200 bg-red-500/10 p-6 text-center">
          <AlertTriangle className="mx-auto mb-2 h-6 w-6 text-red-600" />
          <p className="text-sm font-medium text-red-300">
            {loadError ?? "Gagal memuat data."}
          </p>
          <Link
            href="/catalog"
            className="mt-4 inline-block rounded-lg bg-zinc-900 text-white px-4 py-2 text-xs font-semibold text-white"
          >
            Coba Lagi
          </Link>
        </div>
      ) : (
        <MaterialCatalogPanel materials={rows} unitOptions={unitOptions} />
      )}
    </AppShell>
  );
}
