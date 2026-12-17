export const BANGKOK_TIMEZONE = "Asia/Bangkok";

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/;

/** Bangkok calendar date as `YYYY-MM-DD` (BR-040, section 6.14.7). */
export function todayInBangkok(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: BANGKOK_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Validates a real calendar date in `YYYY-MM-DD` form without timezone conversion. */
export function isValidDateOnly(value: string): boolean {
  if (!dateOnlyPattern.test(value)) return false;
  const [yearText, monthText, dayText] = value.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** `dd MMM yyyy` for a date-only string (BR-040). */
export function formatDateDisplay(value: string | null | undefined): string {
  if (!value || !isValidDateOnly(value)) return "Not recorded";
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year!, month! - 1, day!));
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** `dd MMM yyyy, HH:mm` in Asia/Bangkok for a timestamp. */
export function formatTimestampBangkok(value: Date | string | null | undefined): string {
  if (!value) return "Not recorded";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "Not recorded";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: BANGKOK_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

/** `YYYY-MM-DD HH:mm` in Asia/Bangkok, used by the CSV contract. */
export function formatTimestampForCsv(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BANGKOK_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}`;
}

/** The `YYYY-MM` month key of a date-only string. */
export function monthKeyOf(date: string): string {
  return date.slice(0, 7);
}

/** True for a real calendar month in `YYYY-MM` form. */
export function isValidMonthKey(value: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

/** `October 2026` for a `YYYY-MM` key. */
export function formatMonthDisplay(monthKey: string): string {
  if (!/^\d{4}-\d{2}$/.test(monthKey)) return "Not recorded";
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(Date.UTC(year!, month! - 1, 1));
  return new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/**
 * BR-004: last day of the eighteenth following month. Uses UTC midnights only.
 * Example: 2026-10-20 -> 2028-04-30.
 */
export function completionDeadline(firstExamDate: string): string {
  const [year, month] = firstExamDate.split("-").map(Number);
  const deadline = new Date(Date.UTC(year!, month! - 1 + 19, 0));
  return deadline.toISOString().slice(0, 10);
}

/** Whole calendar days from `today` to `deadline`; negative means overdue. */
export function daysRemaining(deadline: string, today: string): number {
  const [dy, dm, dd] = deadline.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  const deadlineMs = Date.UTC(dy!, dm! - 1, dd!);
  const todayMs = Date.UTC(ty!, tm! - 1, td!);
  return Math.floor((deadlineMs - todayMs) / 86_400_000);
}

/** First day of the month `monthKey` plus an offset, as `YYYY-MM-DD`. */
export function monthStart(monthKey: string, offsetMonths = 0): string {
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(Date.UTC(year!, month! - 1 + offsetMonths, 1));
  return date.toISOString().slice(0, 10);
}

/** The 19-month display window derived from a first exam date (BR-004). */
export function windowMonths(firstExamDate: string): string[] {
  const start = monthKeyOf(firstExamDate);
  return Array.from({ length: 19 }, (_, index) => {
    const date = monthStart(start, index);
    return date.slice(0, 7);
  });
}
