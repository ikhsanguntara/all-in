import { differenceInCalendarDays, format } from "date-fns";
import { DELIVERY_CODE_PREFIX } from "./constants";

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

const WIB_TZ = "Asia/Jakarta";

const dateIdFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: WIB_TZ,
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const shortDateFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: WIB_TZ,
  day: "2-digit",
  month: "2-digit",
  year: "2-digit",
});

const dateTimePartsFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: WIB_TZ,
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function formatDateId(value: Date | string): string {
  return dateIdFormatter.format(toDate(value));
}

export function formatShortDateId(value: Date | string): string {
  return shortDateFormatter.format(toDate(value));
}

export function formatDateTimeId(value: Date | string): string {
  const parts = dateTimePartsFormatter.formatToParts(toDate(value));
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")} ${get("month")} ${get("year")}, ${get("hour")}:${get("minute")}`;
}

export function formatPct(value: number, fractionDigits = 1): string {
  return `${value.toFixed(fractionDigits)}%`;
}

export function formatQty(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Menghasilkan nomor surat jalan standar: SJ-AI-YYYYMM-XXXX
 */
export function formatDeliveryCode(
  date: Date,
  sequenceNumber: number
): string {
  const ym = format(date, "yyyyMM");
  const seq = String(sequenceNumber).padStart(4, "0");
  return `${DELIVERY_CODE_PREFIX}-${ym}-${seq}`;
}

/**
 * Menghasilkan teks countdown menuju target opening mall (mis. "H-14", "Hari H", "H+3").
 * Mengembalikan null jika targetOpeningDate tidak disetel.
 */
export function formatOpeningCountdown(
  targetOpeningDate: Date | string | null | undefined,
  referenceDate: Date = new Date()
): string | null {
  if (!targetOpeningDate) {
    return null;
  }
  const target = toDate(targetOpeningDate);
  const diff = differenceInCalendarDays(target, referenceDate);
  if (diff === 0) return "Hari H";
  if (diff > 0) return `H-${diff}`;
  return `H+${Math.abs(diff)}`;
}

/**
 * Sanitasi nilai sel Excel untuk mencegah CSV/Excel Formula Injection.
 * Nilai string yang diawali =, +, -, @, \t, atau \r diberi prefix apostrof (').
 */
export function sanitizeExcelCell(
  value: string | number | boolean | null | undefined
): string | number | boolean {
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value !== "string") {
    return value;
  }
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }
  return value;
}
