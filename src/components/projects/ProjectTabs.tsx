"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ClipboardList,
  Hammer,
  Images,
  LayoutDashboard,
  PackageCheck,
  PackagePlus,
  Settings,
} from "lucide-react";
import { MANAGER_ROLES, type UserRole } from "@/lib/constants";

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
      visible: true,
    },
    {
      href: `/projects/${projectId}/tasks`,
      label: "Tugas & Jadwal",
      icon: ClipboardList,
      visible: true,
    },
    {
      href: `/projects/${projectId}/tracker`,
      label: "Tracker",
      icon: Activity,
      visible: userRole !== "SUPERVISOR",
    },
    {
      href: `/projects/${projectId}/preparing`,
      label: "Preparing",
      icon: PackagePlus,
      visible: true,
    },
    {
      href: `/projects/${projectId}/materials`,
      label: "Jadwal Pengiriman",
      icon: PackageCheck,
      visible: true,
    },
    {
      href: `/projects/${projectId}/sbo`,
      label: "Material by Owner",
      icon: PackagePlus,
      visible: true,
    },
    {
      href: `/projects/${projectId}/workshop`,
      label: "Workshop",
      icon: Hammer,
      visible: userRole !== "SUPERVISOR",
    },
    {
      href: `/projects/${projectId}/photos`,
      label: "Dokumentasi",
      icon: Images,
      visible: true,
    },
    {
      href: `/projects/${projectId}/settings`,
      label: "Settings",
      icon: Settings,
      visible: MANAGER_ROLES.includes(userRole),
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
