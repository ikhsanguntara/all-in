import { AuditLogPanel } from "@/components/audit/AuditLogPanel";
import { AppShell } from "@/components/layout/AppShell";
import { requirePageRole } from "@/lib/auth";
import { ADMIN_ROLES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function GlobalAuditLogsPage() {
  const session = await requirePageRole(ADMIN_ROLES);

  return (
    <AppShell user={session.user}>
      <AuditLogPanel
        title="Log Aktivitas Sistem"
        subtitle="Pantau siapa yang terakhir menambah, mengubah, atau memproses data di seluruh modul dan proyek."
      />
    </AppShell>
  );
}
