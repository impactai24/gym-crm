import { diffDays, fmtDate } from "./dates";

/** How a gym's software subscription stands today, for the super admin's screens. */
export function subscription(paidTill: string | null, today: string): { label: string; tone: "plain" | "good" | "warn" | "bad"; due: boolean } {
  if (!paidTill) return { label: "No end date", tone: "plain", due: false };
  const d = diffDays(today, paidTill);
  if (d < 0) return { label: `Ended ${-d} day${d === -1 ? "" : "s"} ago`, tone: "bad", due: true };
  if (d === 0) return { label: "Ends today", tone: "bad", due: true };
  if (d <= 7) return { label: `Ends in ${d} day${d === 1 ? "" : "s"}`, tone: "warn", due: true };
  return { label: `Paid till ${fmtDate(paidTill)}`, tone: "good", due: false };
}
