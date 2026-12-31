import { addDays, format, startOfDay } from "date-fns";
import { id as idLocale } from "date-fns/locale";

export interface GeneratedProjectWeek {
  weekNumber: number;
  label: string;
  month: string;
  startDate: Date;
  endDate: Date;
}

/**
 * Menghasilkan daftar minggu W1..Wn secara deterministik dari startDate sampai endDate.
 */
export function generateProjectWeeks(
  startDate: Date,
  endDate: Date
): GeneratedProjectWeek[] {
  const start = startOfDay(startDate);
  const end = startOfDay(endDate);

  if (end < start) {
    throw new Error("Tanggal selesai proyek tidak boleh lebih awal dari tanggal mulai.");
  }

  const weeks: GeneratedProjectWeek[] = [];
  let cursor = start;
  let weekNumber = 1;

  while (cursor <= end) {
    const rawWeekEnd = addDays(cursor, 6);
    const weekEnd = rawWeekEnd > end ? end : rawWeekEnd;
    const monthLabel = format(cursor, "MMM yyyy", { locale: idLocale });

    weeks.push({
      weekNumber,
      label: `W${weekNumber}`,
      month: monthLabel,
      startDate: cursor,
      endDate: weekEnd,
    });

    cursor = addDays(cursor, 7);
    weekNumber += 1;
  }

  return weeks;
}
