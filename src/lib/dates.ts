/*
 * Dates are kept as plain "YYYY-MM-DD" strings (India time), so a plan never shifts by a day
 * because of time zones. All maths is done in UTC on those strings.
 */

const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const toIso = (d: Date) => d.toISOString().slice(0, 10);

/** Today's date in India. */
export function todayIST(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

export function isIsoDate(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = toDate(s);
  return !Number.isNaN(d.getTime()) && toIso(d) === s;
}

export function addDays(iso: string, n: number): string {
  const d = toDate(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return toIso(d);
}

const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();

/** Same day n months later; 31 Jan + 1 month = 28/29 Feb. `clamped` says the day did not exist. */
function shiftMonths(iso: string, n: number): { iso: string; clamped: boolean } {
  const d = toDate(iso);
  const day = d.getUTCDate();
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + n;
  const last = daysInMonth(y, m);
  return { iso: toIso(new Date(Date.UTC(y, m, Math.min(day, last)))), clamped: day > last };
}

/** b - a, in whole days. */
export function diffDays(a: string, b: string): number {
  return Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86_400_000);
}

/**
 * Last valid day of a plan. 1 month from 1 Jan is valid till 31 Jan (the next one starts 1 Feb);
 * 30 days from 1 Jan is valid till 30 Jan.
 */
export function planEnd(start: string, value: number, unit: "day" | "month", quantity = 1): string {
  const total = Math.max(1, value * quantity);
  if (unit === "day") return addDays(start, total - 1);
  const next = shiftMonths(start, total);
  return next.clamped ? next.iso : addDays(next.iso, -1);
}

/**
 * Free days on a plan that were typed in by hand (usually when it was sold): how far its last day is past
 * the plan's own length plus the days added, cut or paused since. Never below 0.
 */
export function extraDays(
  ms: { start_date: string; end_date: string; quantity: number },
  plan: { duration_value: number; duration_unit: "day" | "month" } | undefined,
  moved: number,
): number {
  if (!plan) return 0;
  return Math.max(0, diffDays(addDays(planEnd(ms.start_date, plan.duration_value, plan.duration_unit, ms.quantity), moved), ms.end_date));
}

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { ...opts, timeZone: "UTC" });
const LONG = fmt({ day: "numeric", month: "short", year: "numeric" });
const SHORT = fmt({ day: "numeric", month: "short" });

export const fmtDate = (iso?: string | null) => (iso ? LONG.format(toDate(iso)) : "—");
export const fmtShort = (iso?: string | null) => (iso ? SHORT.format(toDate(iso)) : "—");

const DAY = fmt({ weekday: "long", day: "numeric", month: "long" });
/** "Wednesday 23 December" */
export const fmtDay = (iso: string) => DAY.format(toDate(iso)).replace(",", "");

export function fmtDateTime(ts: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(ts));
}

/** "in 2 days", "today", "3 days ago" for an end date. */
export function daysLeftLabel(daysLeft: number): string {
  if (daysLeft === 0) return "ends today";
  if (daysLeft === 1) return "1 day left";
  if (daysLeft > 1) return `${daysLeft} days left`;
  if (daysLeft === -1) return "ended yesterday";
  return `ended ${-daysLeft} days ago`;
}

/** Same, in the Hinglish used by the WhatsApp messages: "2 din baaki", "aaj aakhri din". */
export function daysLeftHinglish(daysLeft: number): string {
  if (daysLeft === 0) return "aaj aakhri din";
  if (daysLeft > 0) return `${daysLeft} din baaki`;
  return `${-daysLeft} din pehle`;
}

export const monthStart = (iso: string) => `${iso.slice(0, 7)}-01`;
export function prevMonthRange(iso: string): { from: string; to: string } {
  const from = shiftMonths(monthStart(iso), -1).iso;
  return { from, to: addDays(monthStart(iso), -1) };
}

/** The India date ("YYYY-MM-DD") of a timestamp such as a reminder's sent_at. */
export function istDate(ts: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(ts));
}
