import { addDays, fmtDate, isIsoDate, monthStart, prevMonthRange } from "./dates";

/* The periods a report can cover. Payments, Expenses and Reports all read them from here, so their totals agree. */

export const RANGES = [
  { key: "today", label: "Today" },
  { key: "month", label: "This month" },
  { key: "last-month", label: "Last month" },
  { key: "3-months", label: "3 months" },
  { key: "year", label: "This year" },
  { key: "all", label: "All time" },
] as const;

export interface Range {
  key: string;
  from: string;
  to: string;
}
export interface RangeParams {
  range?: string;
  from?: string;
  to?: string;
}

export function resolveRange({ range = "month", from, to }: RangeParams, today: string): Range {
  if (range === "custom" && isIsoDate(from) && isIsoDate(to)) return from <= to ? { key: range, from, to } : { key: range, from: to, to: from };
  if (range === "today") return { key: range, from: today, to: today };
  if (range === "last-month") return { key: range, ...prevMonthRange(today) };
  // This month and the two before it.
  if (range === "3-months") return { key: range, from: prevMonthRange(prevMonthRange(today).from).from, to: today };
  if (range === "year") return { key: range, from: `${today.slice(0, 4)}-01-01`, to: today };
  if (range === "all") return { key: range, from: "2000-01-01", to: "2999-12-31" };
  return { key: "month", from: monthStart(today), to: today };
}

export const rangeLabel = (r: Range) => (r.key === "all" ? "All time" : r.from === r.to ? fmtDate(r.from) : `${fmtDate(r.from)} – ${fmtDate(r.to)}`);

/** The last `n` months, oldest first, as first and last day. */
export function lastMonths(today: string, n: number): { from: string; to: string }[] {
  const out: { from: string; to: string }[] = [];
  let from = monthStart(today);
  let to = today;
  for (let i = 0; i < n; i++) {
    out.unshift({ from, to });
    to = addDays(from, -1);
    from = monthStart(to);
  }
  return out;
}
