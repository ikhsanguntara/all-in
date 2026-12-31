import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ProjectForm } from "@/components/projects/ProjectForm";
import { requirePageRole } from "@/lib/auth";
import { MANAGER_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { getActiveParamsByGroup } from "@/lib/params";

export const dynamic = "force-dynamic";

export default async function NewProjectPage() {
  const session = await requirePageRole(MANAGER_ROLES);
  const db = getDb();

  const [supervisors, categoryParams, typeParams] = await Promise.all([
    db.user.findMany({
      where: { role: "SUPERVISOR", isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true },
    }),
    getActiveParamsByGroup("KATEGORI_PROYEK"),
    getActiveParamsByGroup("TIPE_PROYEK"),
  ]);

  return (
    <AppShell user={session.user}>
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="rounded-lg border border-zinc-800 p-2 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              Buat Proyek Baru
            </h1>
            <p className="text-sm text-zinc-400">
              Minggu proyek (W1..Wn) akan dibuat otomatis sesuai rentang
              tanggal.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-6">
          <ProjectForm
            mode="create"
            supervisorOptions={supervisors}
            categoryOptions={categoryParams.map((p) => p.label)}
            projectTypeOptions={typeParams.map((p) => p.label)}
          />
        </div>
      </div>
    </AppShell>
  );
}
