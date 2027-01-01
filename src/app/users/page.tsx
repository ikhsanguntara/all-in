import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  UserManagementPanel,
  type UserRow,
} from "@/components/settings/UserManagementPanel";
import { requirePageRole } from "@/lib/auth";
import { ADMIN_ROLES } from "@/lib/constants";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const session = await requirePageRole(ADMIN_ROLES);

  let rows: UserRow[] | null = null;
  let hasDefaultPassword = false;
  let loadError: string | null = null;

  try {
    const db = getDb();
    const now = new Date();
    const [users, defaultPassSetting] = await Promise.all([
      db.user.findMany({
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true,
          _count: {
            select: {
              sessions: {
                where: {
                  expiresAt: { gt: now },
                },
              },
            },
          },
        },
      }),
      db.appSetting.findUnique({
        where: { key: "DEFAULT_USER_PASSWORD" },
        select: { value: true },
      }),
    ]);

    hasDefaultPassword = Boolean(
      defaultPassSetting && defaultPassSetting.value.length >= 8
    );

    rows = users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive,
      createdAt: u.createdAt.toISOString(),
      activeSessionCount: u._count.sessions,
    }));
  } catch (error) {
    console.error("[users] Gagal memuat daftar pengguna:", error);
    loadError = "Gagal memuat daftar pengguna dari database.";
  }

  return (
    <AppShell user={session.user}>
      {loadError || !rows ? (
        <div className="rounded-xl border border-red-200 bg-red-500/10 p-6 text-center">
          <AlertTriangle className="mx-auto mb-2 h-6 w-6 text-red-600" />
          <p className="text-sm font-medium text-red-300">
            {loadError ?? "Terjadi kesalahan saat memuat data."}
          </p>
          <Link
            href="/users"
            className="mt-4 inline-block rounded-lg bg-zinc-900 text-white px-4 py-2 text-xs font-semibold text-white"
          >
            Coba Lagi
          </Link>
        </div>
      ) : (
        <UserManagementPanel
          currentUserId={session.user.id}
          users={rows}
          hasDefaultPassword={hasDefaultPassword}
        />
      )}
    </AppShell>
  );
}
