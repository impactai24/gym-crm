import type { Tone } from "@/components/ui";
import { daysLeftLabel } from "./dates";

export type Status = "active" | "expiring" | "expired" | "left" | "none";

export const STATUS_LABEL: Record<Status, string> = {
  active: "Active",
  expiring: "Expiring soon",
  expired: "Expired",
  left: "Left gym",
  none: "No plan",
};

export const STATUS_TONE: Record<Status, Tone> = {
  active: "good",
  expiring: "warn",
  expired: "bad",
  left: "plain",
  none: "plain",
};

/** "Active · 23 days left", "Expired · ended 3 days ago". */
export function statusText(status: Status, daysLeft: number | null): string {
  if (status === "left" || status === "none" || daysLeft === null) return STATUS_LABEL[status];
  return daysLeftLabel(daysLeft);
}
