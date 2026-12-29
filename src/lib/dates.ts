import { TIME_ZONE } from "@/i18n/config";

// Dates are stored as ISO strings (YYYY-MM-DD). For calculating and formatting they become noon UTC, so no time zone
// can shift them to the previous or next day.

// Today as ISO date in the band's time zone, not in the server's (usually UTC)
export function todayIso(): string {
  // sv-SE formats as YYYY-MM-DD
  return new Intl.DateTimeFormat("sv-SE", { timeZone: TIME_ZONE }).format(new Date());
}

export function isoToDate(iso: string): Date {
  return new Date(`${iso}T12:00:00Z`);
}

// For dates created with Date.UTC
export function dateToIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

// Whole days from `from` to `to`, negative if `to` lies before `from`
export function daysBetween(from: string, to: string): number {
  return Math.round((isoToDate(to).getTime() - isoToDate(from).getTime()) / 86_400_000);
}

export function daysUntil(iso: string, today = todayIso()): number {
  return daysBetween(today, iso);
}

function format(iso: string, locale: string, options: Intl.DateTimeFormatOptions): string {
  return isoToDate(iso).toLocaleDateString(locale, { ...options, timeZone: "UTC" });
}

// Short date, e.g. 12.10.2026
export function formatDate(iso: string | null | undefined, locale: string): string {
  if (!iso) return "";
  return format(iso, locale, { day: "2-digit", month: "2-digit", year: "numeric" });
}

// Day of a point in time from the database (UTC, "2026-10-12 18:30:00") in the band's time zone, e.g. 12.10.2026
export function formatTimestampDate(timestamp: string, locale: string): string {
  return new Date(`${timestamp.replace(" ", "T")}Z`).toLocaleDateString(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: TIME_ZONE,
  });
}

// Day and month without the year, from an ISO date or MM-DD: "30.09." (short) or "30. September" (long)
export function formatDayMonth(value: string, locale: string, style: "short" | "long" = "short"): string {
  // 2000 is a leap year, so 02-29 works as well
  const iso = value.length === 5 ? `2000-${value}` : value;
  return format(
    iso,
    locale,
    style === "long" ? { day: "numeric", month: "long" } : { day: "2-digit", month: "2-digit" },
  );
}

// e.g. "Samstag, 12. Juni 2027"
export function formatLongDate(iso: string, locale: string): string {
  return format(iso, locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

// For calendar sheets: "Sa", "12", "Juni", 2027
export function dateParts(iso: string, locale: string) {
  return {
    weekday: format(iso, locale, { weekday: "short" }).replace(".", ""),
    day: format(iso, locale, { day: "2-digit" }),
    month: format(iso, locale, { month: "short" }).replace(".", ""),
    year: isoToDate(iso).getUTCFullYear(),
  };
}

// Month names in the given language, January first
export function monthNames(locale: string): string[] {
  const names = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" });
  return Array.from({ length: 12 }, (_, i) => names.format(new Date(Date.UTC(2000, i, 1))));
}

// Name of a month given as number, 1 = January
export function monthName(month: number | null | undefined, locale: string): string {
  return month ? (monthNames(locale)[month - 1] ?? "") : "";
}
