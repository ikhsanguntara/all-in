import { RoleGuidePanel } from "@/components/guide/RoleGuidePanel";
import { AppShell } from "@/components/layout/AppShell";
import { requirePageAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function RoleGuidePage() {
  const session = await requirePageAuth();

  return (
    <AppShell user={session.user}>
      <RoleGuidePanel
        userRole={session.user.role}
        userName={session.user.name}
      />
    </AppShell>
  );
}
