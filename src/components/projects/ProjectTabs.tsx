"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ClipboardList,
  Hammer,
  History,
  Images,
  LayoutDashboard,
  PackageCheck,
  PackagePlus,
  Settings,
} from "lucide-react";
import { PROJECT_MENU_ROLES, type UserRole } from "@/lib/constants";

interface ProjectTabsProps {
  projectId: string;
  userRole: UserRole;
}

export function ProjectTabs({ projectId, userRole }: ProjectTabsProps) {
  const pathname = usePathname();

  const tabs = [
    {
      href: `/projects/${projectId}`,
      label: "Overview",
      icon: LayoutDashboard,
      visible: PROJECT_MENU_ROLES.OVERVIEW.includes(userRole),
    },
    {
      href:
        userRole === "SUPERVISOR"
          ? `/projects/${projectId}/tasks?view=gantt`
          : `/projects/${projectId}/tasks`,
      label: userRole === "SUPERVISOR" ? "Gantt Chart" : "Tugas & Jadwal",
      icon: ClipboardList,
      visible: PROJECT_MENU_ROLES.TASKS.includes(userRole),
    },
    {
      href: `/projects/${projectId}/tracker`,
      label: "Tracker",
      icon: Activity,
      visible: PROJECT_MENU_ROLES.TRACKER.includes(userRole),
    },
    {
      href: `/projects/${projectId}/preparing?tab=spec`,
      label: "Material List",
      icon: ClipboardList,
      visible: PROJECT_MENU_ROLES.PREPARING.includes(userRole),
    },
    {
      href: `/projects/${projectId}/preparing?tab=request`,
      label: "Propose Kebutuhan",
      icon: PackagePlus,
      visible: PROJECT_MENU_ROLES.PREPARING.includes(userRole),
    },
    {
      href: `/projects/${projectId}/materials`,
      label: "Jadwal Pengiriman",
      icon: PackageCheck,
      visible: PROJECT_MENU_ROLES.MATERIALS.includes(userRole),
    },
    {
      href: `/projects/${projectId}/sbo`,
      label: "Material by Owner",
      icon: PackagePlus,
      visible: PROJECT_MENU_ROLES.SBO.includes(userRole),
    },
    {
      href: `/projects/${projectId}/workshop`,
      label: "Workshop",
      icon: Hammer,
      visible: PROJECT_MENU_ROLES.WORKSHOP.includes(userRole),
    },
    {
      href: `/projects/${projectId}/photos`,
      label: "Dokumentasi",
      icon: Images,
      visible: PROJECT_MENU_ROLES.PHOTOS.includes(userRole),
    },
    {
      href: `/projects/${projectId}/activity`,
      label: "Log Aktivitas",
      icon: History,
      visible: PROJECT_MENU_ROLES.ACTIVITY.includes(userRole),
    },
    {
      href: `/projects/${projectId}/settings`,
      label: "Settings",
      icon: Settings,
      visible: PROJECT_MENU_ROLES.SETTINGS.includes(userRole),
    },
  ].filter((t) => t.visible);

  return (
    <div className="flex gap-2 overflow-x-auto border-b border-zinc-200 pb-3 md:hidden">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
              isActive
                ? "border border-zinc-300 bg-zinc-200 text-zinc-900"
                : "border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
