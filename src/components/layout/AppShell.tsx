"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Activity,
  BarChart3,
  BookOpen,
  Boxes,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  FolderKanban,
  Hammer,
  History,
  Images,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  PackagePlus,
  Settings,
  SlidersHorizontal,
  Truck,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { ChangePasswordModal } from "@/components/auth/ChangePasswordModal";
import {
  ADMIN_ROLES,
  PROJECT_MENU_ROLES,
  USER_ROLE_LABELS,
  WAREHOUSE_ROLES,
  type UserRole,
} from "@/lib/constants";

interface AppShellProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
  activeProjectId?: string;
  projectName?: string;
  children: React.ReactNode;
}

interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function AppShell({
  user,
  activeProjectId,
  projectName,
  children,
}: AppShellProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentView = searchParams.get("view");
  const currentTab = searchParams.get("tab");

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setIsMobileMenuOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileMenuOpen]);

  const mainLinks = [
    {
      href: "/dashboard",
      label: "Proyek",
      icon: FolderKanban,
      visible: true,
    },
    {
      href: "/guide",
      label: "Panduan Kerja",
      icon: BookOpen,
      visible: true,
    },
  ];

  const projectLinks = [
    {
      href: activeProjectId ? `/projects/${activeProjectId}` : "#",
      label: "Overview",
      icon: LayoutDashboard,
      match: () => pathname === `/projects/${activeProjectId}`,
      visible: PROJECT_MENU_ROLES.OVERVIEW.includes(user.role),
    },
    {
      href: activeProjectId
        ? `/projects/${activeProjectId}/tasks?view=table`
        : "#",
      label: "Tabel BOQ",
      icon: CalendarDays,
      match: () =>
        pathname === `/projects/${activeProjectId}/tasks` &&
        (!currentView || currentView === "table"),
      visible: PROJECT_MENU_ROLES.TRACKER.includes(user.role),
    },
    {
      href: activeProjectId
        ? `/projects/${activeProjectId}/tasks?view=gantt`
        : "#",
      label: "Gantt Chart",
      icon: BarChart3,
      match: () =>
        pathname === `/projects/${activeProjectId}/tasks` &&
        currentView === "gantt",
      visible: PROJECT_MENU_ROLES.TASKS.includes(user.role),
    },
    {
      href: activeProjectId ? `/projects/${activeProjectId}/tracker` : "#",
      label: "Tracker & Kurva S",
      icon: Activity,
      match: () => pathname === `/projects/${activeProjectId}/tracker`,
      visible: PROJECT_MENU_ROLES.TRACKER.includes(user.role),
    },
    {
      href: activeProjectId
        ? `/projects/${activeProjectId}/preparing?tab=spec`
        : "#",
      label: "Material List (PM)",
      icon: FileSpreadsheet,
      match: () =>
        pathname === `/projects/${activeProjectId}/preparing` &&
        (!currentTab || currentTab === "spec"),
      visible: PROJECT_MENU_ROLES.PREPARING.includes(user.role),
    },
    {
      href: activeProjectId
        ? `/projects/${activeProjectId}/preparing?tab=request`
        : "#",
      label: "Propose Kebutuhan",
      icon: PackagePlus,
      match: () =>
        pathname === `/projects/${activeProjectId}/preparing` &&
        currentTab === "request",
      visible: PROJECT_MENU_ROLES.PREPARING.includes(user.role),
    },
    {
      href: activeProjectId ? `/projects/${activeProjectId}/materials` : "#",
      label: "Jadwal Pengiriman",
      icon: Truck,
      match: () => pathname === `/projects/${activeProjectId}/materials`,
      visible: PROJECT_MENU_ROLES.MATERIALS.includes(user.role),
    },
    {
      href: activeProjectId ? `/projects/${activeProjectId}/sbo` : "#",
      label: "Material by Owner",
      icon: PackageCheck,
      match: () => pathname === `/projects/${activeProjectId}/sbo`,
      visible: PROJECT_MENU_ROLES.SBO.includes(user.role),
    },
    {
      href: activeProjectId ? `/projects/${activeProjectId}/workshop` : "#",
      label: "Produksi Workshop",
      icon: Hammer,
      match: () => pathname === `/projects/${activeProjectId}/workshop`,
      visible: PROJECT_MENU_ROLES.WORKSHOP.includes(user.role),
    },
    {
      href: activeProjectId ? `/projects/${activeProjectId}/photos` : "#",
      label: "Dokumentasi",
      icon: Images,
      match: () => pathname === `/projects/${activeProjectId}/photos`,
      visible: PROJECT_MENU_ROLES.PHOTOS.includes(user.role),
    },
    {
      href: activeProjectId ? `/projects/${activeProjectId}/activity` : "#",
      label: "Log Aktivitas",
      icon: History,
      match: () => pathname === `/projects/${activeProjectId}/activity`,
      visible: PROJECT_MENU_ROLES.ACTIVITY.includes(user.role),
    },
    {
      href: activeProjectId ? `/projects/${activeProjectId}/import` : "#",
      label: "Import BOQ",
      icon: FileSpreadsheet,
      match: () => pathname === `/projects/${activeProjectId}/import`,
      visible: PROJECT_MENU_ROLES.IMPORT.includes(user.role),
    },
    {
      href: activeProjectId ? `/projects/${activeProjectId}/settings` : "#",
      label: "Settings Proyek",
      icon: Settings,
      match: () => pathname === `/projects/${activeProjectId}/settings`,
      visible: PROJECT_MENU_ROLES.SETTINGS.includes(user.role),
    },
  ].filter((item) => item.visible);

  const companyLinks = [
    {
      href: "/catalog",
      label: "Katalog Material",
      icon: Boxes,
      visible: WAREHOUSE_ROLES.includes(user.role),
    },
    {
      href: "/inventory",
      label: "Inventaris Alat",
      icon: Wrench,
      visible: WAREHOUSE_ROLES.includes(user.role),
    },
    {
      href: "/users",
      label: "User & Role",
      icon: Users,
      visible: ADMIN_ROLES.includes(user.role),
    },
    {
      href: "/params",
      label: "Master Parameter",
      icon: SlidersHorizontal,
      visible: ADMIN_ROLES.includes(user.role),
    },
    {
      href: "/audit-logs",
      label: "Log Aktivitas",
      icon: History,
      visible: ADMIN_ROLES.includes(user.role),
    },
    {
      href: "/settings",
      label: "Settings",
      icon: Settings,
      visible: ADMIN_ROLES.includes(user.role),
    },
  ].filter((item) => item.visible);

  // Build Breadcrumbs dynamically from pathname & view
  const breadcrumbs: BreadcrumbItem[] = [{ label: "Proyek", href: "/dashboard" }];
  if (pathname === "/projects/new") {
    breadcrumbs.push({ label: "Buat Proyek Baru" });
  } else if (pathname.startsWith("/catalog")) {
    breadcrumbs[0] = { label: "Katalog Material" };
  } else if (pathname.startsWith("/guide")) {
    breadcrumbs[0] = { label: "Panduan Kerja" };
  } else if (pathname.startsWith("/inventory")) {
    breadcrumbs[0] = { label: "Inventaris Alat" };
  } else if (pathname.startsWith("/users")) {
    breadcrumbs[0] = { label: "User & Role" };
  } else if (pathname.startsWith("/params")) {
    breadcrumbs[0] = { label: "Master Parameter" };
  } else if (pathname.startsWith("/audit-logs")) {
    breadcrumbs[0] = { label: "Log Aktivitas" };
  } else if (pathname.startsWith("/settings")) {
    breadcrumbs[0] = { label: "Settings" };
  } else if (activeProjectId) {
    breadcrumbs.push({
      label: projectName || "Detail Proyek",
      href: `/projects/${activeProjectId}`,
    });
    if (pathname === `/projects/${activeProjectId}`) {
      breadcrumbs.push({ label: "Overview" });
    } else if (pathname.endsWith("/tasks")) {
      const viewLabel =
        currentView === "gantt" ? "Gantt Chart" : "Tabel BOQ";
      breadcrumbs.push({ label: viewLabel });
    } else if (pathname.endsWith("/tracker")) {
      breadcrumbs.push({ label: "Tracker & Kurva S" });
    } else if (pathname.endsWith("/preparing")) {
      breadcrumbs.push({
        label: currentTab === "request" ? "Propose Kebutuhan" : "Material List (PM)",
      });
    } else if (pathname.endsWith("/materials")) {
      breadcrumbs.push({ label: "Jadwal Pengiriman" });
    } else if (pathname.endsWith("/sbo")) {
      breadcrumbs.push({ label: "Material by Owner" });
    } else if (pathname.endsWith("/workshop")) {
      breadcrumbs.push({ label: "Produksi Workshop" });
    } else if (pathname.endsWith("/photos")) {
      breadcrumbs.push({ label: "Dokumentasi" });
    } else if (pathname.endsWith("/activity")) {
      breadcrumbs.push({ label: "Log Aktivitas" });
    } else if (pathname.endsWith("/import")) {
      breadcrumbs.push({ label: "Import BOQ" });
    } else if (pathname.endsWith("/settings")) {
      breadcrumbs.push({ label: "Settings Proyek" });
    }
  }

  return (
    <div className="flex min-h-screen w-full bg-zinc-100 text-zinc-900">
      {/* Desktop Sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-zinc-800 bg-zinc-950 text-zinc-100 transition-all duration-200 md:flex ${
          isCollapsed ? "w-[72px]" : "w-64"
        }`}
      >
          <div className="flex h-16 items-center justify-between border-b border-zinc-800 px-4">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 overflow-hidden"
              title="All Interior Ops"
            >
              <img
                src="/logo-ai.png"
                alt="All Interior"
                className="h-8 w-8 shrink-0 rounded-md bg-black object-cover"
              />
              {!isCollapsed && (
                <span className="truncate text-sm font-semibold tracking-tight text-white">
                  All Interior Ops
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setIsCollapsed((prev) => !prev)}
              aria-label={isCollapsed ? "Perlebar sidebar" : "Kecilkan sidebar"}
              className="rounded-md p-1.5 text-zinc-400 transition hover:bg-zinc-900 hover:text-white"
            >
              {isCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          </div>

          <nav className="flex-1 space-y-5 overflow-y-auto p-3">
            <div className="space-y-1">
              {mainLinks.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={isCollapsed ? item.label : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      isActive
                        ? "bg-white text-zinc-950 font-semibold"
                        : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
                    } ${isCollapsed ? "justify-center" : ""}`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!isCollapsed && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </Link>
                );
              })}
            </div>

            <div className="space-y-1">
              {!isCollapsed && (
                <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  {activeProjectId
                    ? "Menu Proyek"
                    : "Menu Proyek (Pilih Proyek)"}
                </p>
              )}
              {projectLinks.map((item) => {
                const Icon = item.icon;
                const disabled = !activeProjectId;
                if (disabled) {
                  return (
                    <div
                      key={item.label}
                      title={isCollapsed ? item.label : undefined}
                      className={`flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 ${
                        isCollapsed ? "justify-center" : ""
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!isCollapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </div>
                  );
                }
                const isActive = item.match();
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    title={isCollapsed ? item.label : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      isActive
                        ? "bg-white text-zinc-950 font-semibold"
                        : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
                    } ${isCollapsed ? "justify-center" : ""}`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!isCollapsed && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </Link>
                );
              })}
            </div>

            <div className="space-y-1 border-t border-zinc-800 pt-3">
              {!isCollapsed && (
                <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Perusahaan
                </p>
              )}
              {companyLinks.map((item) => {
                const Icon = item.icon;
                const isActive = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={isCollapsed ? item.label : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      isActive
                        ? "bg-white text-zinc-950 font-semibold"
                        : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
                    } ${isCollapsed ? "justify-center" : ""}`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!isCollapsed && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          </nav>

          <div className="border-t border-zinc-800 p-3">
            <div
              className={`flex items-center gap-2.5 ${
                isCollapsed ? "justify-center" : "mb-3 px-1"
              }`}
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-xs font-bold text-white">
                {user.name[0]?.toUpperCase() ?? "U"}
              </div>
              {!isCollapsed && (
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-zinc-400">
                    {USER_ROLE_LABELS[user.role]}
                  </p>
                </div>
              )}
            </div>
            {!isCollapsed && (
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => setIsChangePasswordOpen(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-800 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-900 hover:text-white"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Ganti Password
                </button>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-800 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-900 hover:text-white"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Keluar
                  </button>
                </form>
              </div>
            )}
          </div>
        </aside>

      {/* Right Column: Sticky Topbar (Breadcrumb) + Full-Width Main */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-100 px-3 backdrop-blur sm:gap-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              aria-label="Buka menu navigasi"
              onClick={() => setIsMobileMenuOpen(true)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-950 md:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <Link
              href="/dashboard"
              className="flex shrink-0 items-center gap-2 md:hidden"
            >
              <img
                src="/logo-ai.png"
                alt="All Interior"
                className="h-7 w-7 rounded bg-black object-cover"
              />
            </Link>
            <nav
              aria-label="Breadcrumb"
              className="flex min-w-0 items-center gap-1.5 text-sm"
            >
              {breadcrumbs.map((crumb, index) => {
                const isLast = index === breadcrumbs.length - 1;
                return (
                  <div
                    key={`${crumb.label}-${index}`}
                    className="flex min-w-0 items-center gap-1.5"
                  >
                    {index > 0 && (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-600" />
                    )}
                    {crumb.href && !isLast ? (
                      <Link
                        href={crumb.href}
                        className="truncate text-zinc-500 transition hover:text-zinc-950"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span
                        className={`truncate ${
                          isLast
                            ? "font-semibold text-zinc-900"
                            : "text-zinc-500"
                        }`}
                      >
                        {crumb.label}
                      </span>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 sm:inline-block">
              {user.name} ·{" "}
              <span className="text-zinc-900">
                {USER_ROLE_LABELS[user.role]}
              </span>
            </span>
            <button
              type="button"
              aria-label="Ganti Password"
              onClick={() => setIsChangePasswordOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-950"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ganti Password</span>
            </button>
            <form action={logoutAction}>
              <button
                type="submit"
                aria-label="Keluar"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-950"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </form>
          </div>
        </header>

        {/* Mobile Nav */}
        <nav className="flex gap-1 overflow-x-auto border-b border-zinc-200 bg-white px-4 py-2 md:hidden">
            {[...mainLinks, ...companyLinks].map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== "/dashboard" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-medium ${
                    isActive
                      ? "bg-zinc-900 text-white"
                      : "bg-zinc-100 text-zinc-700"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
        </nav>

        {/* Full-Width Content Container */}
        <main className="w-full flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {isMobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu Navigasi"
          className="fixed inset-0 z-50 flex md:hidden"
        >
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-zinc-800 bg-zinc-950 text-zinc-100 shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-zinc-800 px-4">
              <Link
                href="/dashboard"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-2.5 overflow-hidden"
              >
                <img
                  src="/logo-ai.png"
                  alt="All Interior"
                  className="h-8 w-8 shrink-0 rounded-md bg-black object-cover"
                />
                <span className="truncate text-sm font-semibold tracking-tight text-white">
                  All Interior Ops
                </span>
              </Link>
              <button
                type="button"
                aria-label="Tutup menu navigasi"
                onClick={() => setIsMobileMenuOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-zinc-400 transition hover:bg-zinc-900 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex-1 space-y-5 overflow-y-auto p-3">
              <div className="space-y-1">
                {mainLinks.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                        isActive
                          ? "bg-white font-semibold text-zinc-950"
                          : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>

              <div className="space-y-1">
                <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  {activeProjectId
                    ? "Menu Proyek"
                    : "Menu Proyek (Pilih Proyek)"}
                </p>
                {projectLinks.map((item) => {
                  const Icon = item.icon;
                  const disabled = !activeProjectId;
                  if (disabled) {
                    return (
                      <div
                        key={item.label}
                        className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-600"
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </div>
                    );
                  }
                  const isActive = item.match();
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                        isActive
                          ? "bg-white font-semibold text-zinc-950"
                          : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>

              {companyLinks.length > 0 && (
                <div className="space-y-1 border-t border-zinc-800 pt-3">
                  <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    Perusahaan
                  </p>
                  {companyLinks.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                          isActive
                            ? "bg-white font-semibold text-zinc-950"
                            : "text-zinc-300 hover:bg-zinc-900 hover:text-white"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </nav>

            <div className="border-t border-zinc-800 p-3">
              <div className="mb-3 flex items-center gap-2.5 px-1">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-xs font-bold text-white">
                  {user.name[0]?.toUpperCase() ?? "U"}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-zinc-400">
                    {USER_ROLE_LABELS[user.role]}
                  </p>
                </div>
              </div>
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    setIsChangePasswordOpen(true);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-800 px-3 py-2.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-900 hover:text-white"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Ganti Password
                </button>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-800 px-3 py-2.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-900 hover:text-white"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Keluar
                  </button>
                </form>
              </div>
            </div>
          </aside>
        </div>
      )}

      <ChangePasswordModal
        open={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
        userEmail={user.email}
      />
    </div>
  );
}
