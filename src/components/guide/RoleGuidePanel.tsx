"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  ShieldCheck,
} from "lucide-react";
import {
  ADMIN_ROLES,
  USER_ROLES,
  USER_ROLE_LABELS,
  type UserRole,
} from "@/lib/constants";
import { ROLE_GUIDES } from "@/lib/role-guides";

interface RoleGuidePanelProps {
  userRole: UserRole;
  userName: string;
}

export function RoleGuidePanel({ userRole, userName }: RoleGuidePanelProps) {
  const canInspectAllRoles = ADMIN_ROLES.includes(userRole);
  const [selectedRole, setSelectedRole] = useState<UserRole>(userRole);
  const guide = ROLE_GUIDES[selectedRole];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
              <BookOpen className="h-3.5 w-3.5" />
              Panduan Operasional · {USER_ROLE_LABELS[selectedRole]}
            </div>
            <h1 className="text-xl font-bold tracking-tight text-zinc-900 sm:text-2xl">
              {guide.title}
            </h1>
            <p className="text-xs text-zinc-600 sm:text-sm">
              Halo <span className="font-semibold text-zinc-900">{userName}</span>,{" "}
              {guide.tagline}
            </p>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
          >
            Ke Daftar Proyek
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Role switcher khusus OWNER / ADMIN */}
        {canInspectAllRoles && (
          <div className="mt-4 border-t border-zinc-200 pt-4">
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Lihat Panduan Role Lain (Mode Owner / Admin)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {USER_ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setSelectedRole(r)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    selectedRole === r
                      ? "bg-zinc-900 text-white"
                      : "border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100"
                  }`}
                >
                  {USER_ROLE_LABELS[r]}
                  {r === userRole ? " (Anda)" : ""}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Ringkasan Scope & Menu Tersedia */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
            <ShieldCheck className="h-4 w-4 text-amber-600" />
            Tanggung Jawab &amp; Scope
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-zinc-600 sm:text-sm">
            {guide.scopeSummary}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
            <Compass className="h-4 w-4 text-amber-600" />
            Menu yang Tersedia untuk Role Ini
          </h2>
          <ul className="mt-2.5 space-y-1.5">
            {guide.accessibleMenus.map((menu) => (
              <li
                key={menu}
                className="flex items-start gap-2 text-xs text-zinc-700"
              >
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>{menu}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Langkah Kerja Berurutan */}
      <div className="rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-zinc-900 sm:text-base">
          Alur Kerja yang Harus Dilakukan
        </h2>
        <p className="mt-0.5 text-xs text-zinc-500">
          Ikuti langkah di bawah ini secara berurutan sesuai tugas role{" "}
          {USER_ROLE_LABELS[selectedRole]}.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {guide.dailySteps.map((step) => (
            <div
              key={step.title}
              className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-zinc-50/70 p-4"
            >
              <div>
                <h3 className="text-sm font-semibold text-zinc-900">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                  {step.description}
                </p>
              </div>
              <div className="mt-3 pt-2">
                <Link
                  href={step.href}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-100"
                >
                  {step.menuLabel}
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Aturan Penting */}
      <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-900">
          <AlertCircle className="h-4 w-4 text-amber-600" />
          Aturan Penting &amp; Catatan Sistem
        </h2>
        <ul className="mt-2.5 space-y-1.5">
          {guide.importantRules.map((rule) => (
            <li key={rule} className="text-xs leading-relaxed text-amber-900/90">
              • {rule}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
