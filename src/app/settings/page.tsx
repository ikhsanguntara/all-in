import Link from "next/link";
import { Database, FolderLock, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AppSettingsForm } from "@/components/settings/AppSettingsForm";
import { requirePageRole } from "@/lib/auth";
import {
  ADMIN_ROLES,
  DELIVERY_CODE_PREFIX,
  MAX_IMAGE_DIMENSION_PX,
  MAX_UPLOAD_SIZE_BYTES,
} from "@/lib/constants";
import { getDb } from "@/lib/db";
import { getEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await requirePageRole(ADMIN_ROLES);
  const env = getEnv();
  const db = getDb();

  const defaultPassSetting = await db.appSetting.findUnique({
    where: { key: "DEFAULT_USER_PASSWORD" },
    select: { value: true },
  });

  return (
    <AppShell user={session.user}>
      <div className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              Pengaturan Aplikasi
            </h1>
            <p className="text-sm text-zinc-400">
              Konfigurasi sistem, standar operasional, dan parameter global All
              Interior Ops. Untuk kelola akun & role, buka menu{" "}
              <Link
                href="/users"
                className="font-medium text-amber-400 underline underline-offset-4"
              >
                User & Role
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-2">
            <div className="flex items-center gap-2 text-amber-400">
              <ShieldCheck className="h-4 w-4" />
              <h2 className="text-sm font-semibold text-zinc-100">
                Keamanan & Session
              </h2>
            </div>
            <p className="text-xs text-zinc-400">
              Cookie Secure:{" "}
              <span className="font-mono text-zinc-200">
                {env.COOKIE_SECURE ? "true (HTTPS)" : "false (HTTP Lokal)"}
              </span>
            </p>
            <p className="text-xs text-zinc-400">
              Environment:{" "}
              <span className="font-mono text-zinc-200">{env.NODE_ENV}</span>
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-2">
            <div className="flex items-center gap-2 text-amber-400">
              <FolderLock className="h-4 w-4" />
              <h2 className="text-sm font-semibold text-zinc-100">
                Penyimpanan & Foto
              </h2>
            </div>
            <p className="text-xs text-zinc-400">
              Direktori Upload:{" "}
              <span className="font-mono text-zinc-200">{env.UPLOAD_DIR}</span>
            </p>
            <p className="text-xs text-zinc-400">
              Batas Foto:{" "}
              <span className="text-zinc-200">
                {MAX_UPLOAD_SIZE_BYTES / (1024 * 1024)} MB · Max{" "}
                {MAX_IMAGE_DIMENSION_PX}px (WebP)
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-2">
            <div className="flex items-center gap-2 text-amber-400">
              <Database className="h-4 w-4" />
              <h2 className="text-sm font-semibold text-zinc-100">
                Standar Operasional
              </h2>
            </div>
            <p className="text-xs text-zinc-400">
              Prefix Surat Jalan:{" "}
              <span className="font-mono text-zinc-200">
                {DELIVERY_CODE_PREFIX}-YYYYMM-XXXX
              </span>
            </p>
            <p className="text-xs text-zinc-400">
              Stok Atomik:{" "}
              <span className="text-emerald-300">
                Aktif (PostgreSQL CHECK &gt;= 0)
              </span>
            </p>
          </div>
        </div>

        <AppSettingsForm
          initialDefaultPassword={defaultPassSetting?.value ?? ""}
        />
      </div>
    </AppShell>
  );
}
