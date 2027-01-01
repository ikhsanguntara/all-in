"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type {
  ProjectTaskRow,
  ProjectWeekInfo,
} from "@/components/tasks/ProjectTasksPanel";
import { formatShortDateId } from "@/lib/formatters";

interface GanttChartProps {
  tasks: ProjectTaskRow[];
  weeks: ProjectWeekInfo[];
  onSelectTask: (task: ProjectTaskRow) => void;
}

type GanttRow =
  | {
      id: string;
      type: "category";
      label: string;
      isExpanded: boolean;
    }
  | {
      id: string;
      type: "sub";
      label: string;
      isExpanded: boolean;
    }
  | {
      id: string;
      type: "item";
      label: string;
      task: ProjectTaskRow;
    };

export function GanttChart({ tasks, weeks, onSelectTask }: GanttChartProps) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [nowMs] = useState(() => Date.now());

  function toggleExpand(id: string) {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  const rows = useMemo<GanttRow[]>(() => {
    const list: GanttRow[] = [];
    const catKeys: string[] = [];
    const catMap = new Map<string, ProjectTaskRow[]>();

    for (const t of tasks) {
      const key = `${t.categorySortIndex}::${t.categoryCode ?? ""}::${t.categoryName}`;
      if (!catMap.has(key)) {
        catKeys.push(key);
        catMap.set(key, []);
      }
      catMap.get(key)!.push(t);
    }

    for (const key of catKeys) {
      const catItems = catMap.get(key)!;
      const first = catItems[0];
      const catId = `cat-${key}`;
      const isCatExpanded = !collapsed[catId];

      list.push({
        id: catId,
        type: "category",
        label: `${first.categoryCode ? `${first.categoryCode} - ` : ""}${first.categoryName}`,
        isExpanded: isCatExpanded,
      });

      if (!isCatExpanded) continue;

      const subNames: string[] = [];
      const subMap = new Map<string, ProjectTaskRow[]>();
      for (const item of catItems) {
        const sub = item.subCategoryName || "_default";
        if (!subMap.has(sub)) {
          subNames.push(sub);
          subMap.set(sub, []);
        }
        subMap.get(sub)!.push(item);
      }

      for (const subName of subNames) {
        const subItems = subMap.get(subName)!;
        const isDefault = subName === "_default";
        const subId = `sub-${key}-${subName}`;
        const isSubExpanded = !collapsed[subId];

        if (!isDefault) {
          list.push({
            id: subId,
            type: "sub",
            label: subName,
            isExpanded: isSubExpanded,
          });
        }

        if (isDefault || isSubExpanded) {
          for (const item of subItems) {
            list.push({
              id: item.id,
              type: "item",
              label: item.title,
              task: item,
            });
          }
        }
      }
    }

    return list;
  }, [tasks, collapsed]);

  // Hitung posisi garis Today secara dinamis
  const todayWeekOffset = useMemo(() => {
    if (weeks.length === 0) return null;
    for (let i = 0; i < weeks.length; i++) {
      const ws = new Date(weeks[i].startDate).getTime();
      const we = new Date(weeks[i].endDate).getTime() + 86400000;
      if (nowMs >= ws && nowMs <= we) {
        const ratio = Math.max(0, Math.min(1, (nowMs - ws) / (we - ws)));
        return i + ratio;
      }
    }
    return null;
  }, [weeks, nowMs]);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded bg-blue-500/70" />
          Rencana
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded bg-amber-500" />
          Aktual Progres (%)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-0.5 border-l-2 border-dashed border-red-500" />
          Hari Ini
        </span>
      </div>

      <p className="text-[11px] text-zinc-500 md:hidden">
        Geser tabel ke kanan untuk melihat timeline minggu, atau ketuk pekerjaan untuk update progres.
      </p>

      {/* 1 Container Scroll untuk Sticky Kiri (Desktop) & Sticky Atas */}
      <div className="max-h-[600px] overflow-auto touch-pan-x touch-pan-y rounded-xl border border-zinc-200 bg-zinc-100">
        <table className="w-full border-collapse text-xs">
          <thead className="sticky top-0 z-20 bg-white text-zinc-700">
            <tr>
              <th className="w-[185px] min-w-[185px] max-w-[185px] border-b border-r border-zinc-200 bg-white px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-700 md:sticky md:left-0 md:z-30 md:w-[300px] md:min-w-[280px] md:max-w-[340px] md:px-4">
                Daftar Pekerjaan
              </th>
              {weeks.map((w, idx) => (
                <th
                  key={w.id}
                  className="relative min-w-[78px] border-b border-r border-zinc-200 px-2 py-2 text-center font-medium"
                >
                  <div className="text-[10px] font-normal text-zinc-500">
                    {formatShortDateId(w.startDate)}
                  </div>
                  <div className="mt-0.5 text-xs font-bold text-zinc-900">
                    {w.label}
                  </div>
                  <div className="text-[10px] font-normal text-zinc-500">
                    {formatShortDateId(w.endDate)}
                  </div>
                  {todayWeekOffset !== null &&
                    Math.floor(todayWeekOffset) === idx && (
                      <div
                        className="pointer-events-none absolute inset-y-0 z-10 border-l-2 border-dashed border-red-500"
                        style={{
                          left: `${(todayWeekOffset - idx) * 100}%`,
                        }}
                      />
                    )}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-zinc-200/60">
            {rows.map((row) => {
              if (row.type === "category") {
                return (
                  <tr
                    key={row.id}
                    onClick={() => toggleExpand(row.id)}
                    className="cursor-pointer bg-white font-semibold text-zinc-900 hover:bg-zinc-100"
                  >
                    <td className="w-[185px] max-w-[185px] border-r border-zinc-200 bg-white px-3 py-2.5 md:sticky md:left-0 md:z-10 md:w-[300px] md:max-w-[340px]">
                      <div className="flex items-center gap-2">
                        {row.isExpanded ? (
                          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-900" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                        )}
                        <span className="truncate">{row.label}</span>
                      </div>
                    </td>
                    {weeks.map((w) => (
                      <td
                        key={w.id}
                        className="border-r border-zinc-200/50 bg-white"
                      />
                    ))}
                  </tr>
                );
              }

              if (row.type === "sub") {
                return (
                  <tr
                    key={row.id}
                    onClick={() => toggleExpand(row.id)}
                    className="cursor-pointer bg-white font-medium text-zinc-900/90 hover:bg-zinc-50"
                  >
                    <td className="w-[185px] max-w-[185px] border-r border-zinc-200 bg-zinc-100/95 py-2 pl-4 pr-3 md:sticky md:left-0 md:z-10 md:w-[300px] md:max-w-[340px] md:pl-7">
                      <div className="flex items-center gap-1.5">
                        {row.isExpanded ? (
                          <ChevronDown className="h-3 w-3 shrink-0 text-zinc-900" />
                        ) : (
                          <ChevronRight className="h-3 w-3 shrink-0 text-zinc-500" />
                        )}
                        <span className="truncate">{row.label}</span>
                      </div>
                    </td>
                    {weeks.map((w) => (
                      <td key={w.id} className="border-r border-zinc-200/40" />
                    ))}
                  </tr>
                );
              }

              const task = row.task;
              const tStart = new Date(task.startDate).getTime();
              const tEnd = new Date(task.endDate).getTime();

              return (
                <tr
                  key={row.id}
                  onClick={() => onSelectTask(task)}
                  className="cursor-pointer hover:bg-zinc-100/50"
                >
                  <td className="w-[185px] max-w-[185px] border-r border-zinc-200 bg-zinc-100 py-2 pl-5 pr-2.5 md:sticky md:left-0 md:z-10 md:w-[300px] md:max-w-[340px] md:pl-10 md:pr-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-zinc-800">
                        {task.title}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] font-semibold text-zinc-900">
                        {task.progressPct}%
                      </span>
                    </div>
                  </td>
                  {weeks.map((w, idx) => {
                    const wStart = new Date(w.startDate).getTime();
                    const wEnd = new Date(w.endDate).getTime();
                    const overlaps = tStart <= wEnd && tEnd >= wStart;
                    const showToday =
                      todayWeekOffset !== null &&
                      Math.floor(todayWeekOffset) === idx;

                    return (
                      <td
                        key={w.id}
                        className="relative border-r border-zinc-200/40 px-1 py-1.5"
                      >
                        {showToday && (
                          <div
                            className="pointer-events-none absolute inset-y-0 z-10 border-l-2 border-dashed border-red-500/80"
                            style={{
                              left: `${(todayWeekOffset - idx) * 100}%`,
                            }}
                          />
                        )}
                        {overlaps && (
                          <div className="space-y-1">
                            {/* Planned Bar (Blue) */}
                            <div className="h-2.5 w-full rounded bg-blue-500/70" />
                            {/* Actual Progress Bar (Amber) */}
                            {task.progressPct > 0 && (
                              <div className="h-2 w-full overflow-hidden rounded bg-zinc-200">
                                <div
                                  className="h-full bg-amber-500"
                                  style={{ width: `${task.progressPct}%` }}
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
