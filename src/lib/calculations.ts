import { startOfDay } from "date-fns";
import type { TaskStatus } from "./constants";

export interface TaskCalculationInput {
  weight: number | null;
  progressPct: number;
  status: TaskStatus;
  endDate: Date;
  categoryCode: string | null;
  categoryName: string;
  categorySortIndex: number;
}

export interface CategoryProgressSummary {
  categoryCode: string | null;
  categoryName: string;
  categorySortIndex: number;
  totalWeight: number;
  actualWeight: number;
  progressPct: number;
  taskCount: number;
  doneCount: number;
  overdueCount: number;
}

export interface ProjectProgressSummary {
  totalWeight: number;
  actualProgressPct: number;
  taskCount: number;
  doneCount: number;
  overdueCount: number;
  categories: CategoryProgressSummary[];
}

export function calculateIsOverdue(params: {
  endDate: Date;
  status: TaskStatus;
  plannedToDate?: number | null;
  actualToDate?: number | null;
  today?: Date;
}): boolean {
  if (params.status === "DONE") {
    return false;
  }
  const todayStart = startOfDay(params.today ?? new Date());
  const endStart = startOfDay(params.endDate);
  if (endStart < todayStart) {
    return true;
  }
  if (
    typeof params.plannedToDate === "number" &&
    typeof params.actualToDate === "number" &&
    params.plannedToDate > params.actualToDate
  ) {
    return true;
  }
  return false;
}

export function calculateTaskEffectiveWeight(
  weight: number | null | undefined,
  progressPct: number
): number {
  if (typeof weight !== "number" || Number.isNaN(weight)) {
    return 0;
  }
  const clampedPct = Math.min(100, Math.max(0, progressPct));
  return (weight * clampedPct) / 100;
}

export function calculateProjectProgressSummary(
  tasks: TaskCalculationInput[],
  today: Date = new Date()
): ProjectProgressSummary {
  const categoryMap = new Map<string, CategoryProgressSummary>();
  let totalWeight = 0;
  let actualWeightSum = 0;
  let doneCount = 0;
  let overdueCount = 0;

  for (const task of tasks) {
    const w = task.weight ?? 0;
    const eff = calculateTaskEffectiveWeight(w, task.progressPct);
    const isDone = task.status === "DONE";
    const isOverdue = calculateIsOverdue({
      endDate: task.endDate,
      status: task.status,
      today,
    });

    totalWeight += w;
    actualWeightSum += eff;
    if (isDone) doneCount += 1;
    if (isOverdue) overdueCount += 1;

    const key = `${task.categorySortIndex}::${task.categoryCode ?? ""}::${task.categoryName}`;
    const existing = categoryMap.get(key);
    if (existing) {
      existing.totalWeight += w;
      existing.actualWeight += eff;
      existing.taskCount += 1;
      if (isDone) existing.doneCount += 1;
      if (isOverdue) existing.overdueCount += 1;
    } else {
      categoryMap.set(key, {
        categoryCode: task.categoryCode,
        categoryName: task.categoryName,
        categorySortIndex: task.categorySortIndex,
        totalWeight: w,
        actualWeight: eff,
        progressPct: 0,
        taskCount: 1,
        doneCount: isDone ? 1 : 0,
        overdueCount: isOverdue ? 1 : 0,
      });
    }
  }

  const categories = Array.from(categoryMap.values())
    .sort((a, b) => a.categorySortIndex - b.categorySortIndex)
    .map((cat) => ({
      ...cat,
      progressPct:
        cat.totalWeight > 0 ? (cat.actualWeight / cat.totalWeight) * 100 : 0,
    }));

  const actualProgressPct =
    totalWeight > 0 ? (actualWeightSum / totalWeight) * 100 : 0;

  return {
    totalWeight,
    actualProgressPct,
    taskCount: tasks.length,
    doneCount,
    overdueCount,
    categories,
  };
}

export interface SCurveWeekInput {
  id: string;
  weekNumber: number;
  label: string;
  endDate: Date;
}

export interface SCurveWeeklyPlanInput {
  weekId: string;
  plannedWeight: number;
}

export interface SCurveProgressLogInput {
  weekId: string | null;
  actualWeight: number | null;
}

export interface SCurvePoint {
  weekNumber: number;
  label: string;
  plannedCumulative: number;
  actualCumulative: number | null;
}

/**
 * Membangun titik Kurva S (Rencana vs Aktual).
 * Minggu yang belum memiliki data aktual menghasilkan `actualCumulative: null` (bukan 0).
 */
export function buildSCurveSeries(
  weeks: SCurveWeekInput[],
  weeklyPlans: SCurveWeeklyPlanInput[],
  progressLogs: SCurveProgressLogInput[]
): SCurvePoint[] {
  const sortedWeeks = [...weeks].sort((a, b) => a.weekNumber - b.weekNumber);

  const planByWeek = new Map<string, number>();
  for (const plan of weeklyPlans) {
    planByWeek.set(
      plan.weekId,
      (planByWeek.get(plan.weekId) ?? 0) + plan.plannedWeight
    );
  }

  const actualByWeek = new Map<string, number>();
  for (const log of progressLogs) {
    if (log.weekId && typeof log.actualWeight === "number") {
      actualByWeek.set(
        log.weekId,
        (actualByWeek.get(log.weekId) ?? 0) + log.actualWeight
      );
    }
  }

  let lastActualIndex = -1;
  sortedWeeks.forEach((week, index) => {
    if (actualByWeek.has(week.id)) {
      lastActualIndex = index;
    }
  });

  let plannedAcc = 0;
  let actualAcc = 0;

  return sortedWeeks.map((week, index) => {
    plannedAcc += planByWeek.get(week.id) ?? 0;

    let actualCumulative: number | null = null;
    if (index <= lastActualIndex) {
      actualAcc += actualByWeek.get(week.id) ?? 0;
      actualCumulative = Number(actualAcc.toFixed(2));
    }

    return {
      weekNumber: week.weekNumber,
      label: week.label,
      plannedCumulative: Number(plannedAcc.toFixed(2)),
      actualCumulative,
    };
  });
}

export function resolveNextTaskStatus(params: {
  currentStatus: TaskStatus;
  nextProgressPct: number;
  requireReviewBeforeDone: boolean;
}): TaskStatus {
  if (params.nextProgressPct >= 100) {
    return params.requireReviewBeforeDone ? "REVIEW" : "DONE";
  }
  if (
    params.nextProgressPct > 0 &&
    (params.currentStatus === "BACKLOG" || params.currentStatus === "TODO")
  ) {
    return "IN_PROGRESS";
  }
  return params.currentStatus;
}

export function canDragTaskToStatus(
  currentProgressPct: number,
  targetStatus: TaskStatus
): boolean {
  if (
    currentProgressPct > 0 &&
    (targetStatus === "BACKLOG" || targetStatus === "TODO")
  ) {
    return false;
  }
  return true;
}
