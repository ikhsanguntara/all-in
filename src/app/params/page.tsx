import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  ParamMasterPanel,
  type ParamGroupRow,
} from "@/components/params/ParamMasterPanel";
import { requirePageRole } from "@/lib/auth";
import { ADMIN_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ParamsPage() {
  const session = await requirePageRole(ADMIN_ROLES);

  let rows: ParamGroupRow[] | null = null;
  let loadError: string | null = null;

  try {
    const db = getDb();
    const groups = await db.paramGroup.findMany({
      orderBy: [{ isActive: "desc" }, { code: "asc" }],
      include: {
        params: {
          orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
        },
      },
    });

    rows = groups.map((g) => ({
      id: g.id,
      code: g.code,
      name: g.name,
      description: g.description,
      isActive: g.isActive,
      params: g.params.map((p) => ({
        id: p.id,
        groupId: p.groupId,
        code: p.code,
        label: p.label,
        sortOrder: p.sortOrder,
        isActive: p.isActive,
      })),
    }));
  } catch (error) {
    console.error("[params] Gagal memuat master parameter:", error);
    loadError = "Gagal memuat master parameter dari database.";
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
            href="/params"
            className="mt-4 inline-block rounded-lg bg-zinc-900 text-white px-4 py-2 text-xs font-semibold text-white"
          >
            Coba Lagi
          </Link>
        </div>
      ) : (
        <ParamMasterPanel groups={rows} />
      )}
    </AppShell>
  );
}
