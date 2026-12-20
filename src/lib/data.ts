import "server-only";
import { cache } from "react";
import { gymStore } from "./store";
import { requireGym } from "./auth";
import { daysLeftHinglish, diffDays, fmtDate, istDate } from "./dates";
import { inr } from "./money";
import { fmtPhone } from "./phone";
import type { Status } from "./status";
import { fillTemplate, waLink } from "./whatsapp";
import {
  DEFAULT_TEMPLATES,
  payModeLabel,
  type Gym,
  type Member,
  type Membership,
  type Payment,
  type Plan,
  type Reminder,
  type ReminderKind,
} from "./types";

/*
 * Reads everything once per request and works out each member's status, balance and reminders.
 * Every screen uses these same numbers, so the dashboard, member list, reminders and reports always agree.
 */

/** "Expiring soon" on the dashboard and member list means ending within this many days. */
export const EXPIRING_WINDOW = 7;
/** Expired members stay on the reminder list for this many days, then they are treated as gone. */
export const EXPIRED_FOLLOW_UP_DAYS = 30;

/** One gym's data, read once per request. Only this gym's rows: gymStore filters every read by gym_id. */
export const loadGym = cache(async (gymId: string) => {
  const db = gymStore(gymId);
  const [plans, members, memberships, payments, reminders] = await Promise.all([
    db.all<Plan>("gym_plans"),
    db.all<Member>("gym_members"),
    db.all<Membership>("gym_memberships"),
    db.all<Payment>("gym_payments"),
    db.all<Reminder>("gym_reminders"),
  ]);
  return { plans, members, memberships, payments, reminders };
});

/** An empty message box means "use the standard wording". */
export function withDefaults(gym: Gym): Gym {
  const out = { ...gym };
  for (const k of ["expiring_tpl", "expired_tpl", "dues_tpl", "receipt_tpl"] as const) {
    if (!out[k]?.trim()) out[k] = DEFAULT_TEMPLATES[k];
  }
  return out;
}

export type GymData = Awaited<ReturnType<typeof loadGym>>;

export type { Status } from "./status";

export interface MembershipView extends Membership {
  paid: number;
  /** Still to be paid: final_price + admission_fee - paid. */
  due: number;
  discount: number;
}

export interface MemberSummary {
  member: Member;
  /** The membership that ends last (the current one, or the renewal waiting to start). */
  latest: MembershipView | null;
  memberships: MembershipView[];
  status: Status;
  daysLeft: number | null;
  due: number;
  paidTotal: number;
  /** Last expiring/expired reminder sent for the latest membership. */
  lastRenewalReminder: Reminder | null;
  lastDuesReminder: Reminder | null;
}

export function viewMemberships(memberships: Membership[], payments: Payment[]): MembershipView[] {
  const paidBy = new Map<string, number>();
  for (const p of payments) if (p.membership_id) paidBy.set(p.membership_id, (paidBy.get(p.membership_id) ?? 0) + p.amount);
  return memberships.map((m) => {
    const paid = paidBy.get(m.id) ?? 0;
    return { ...m, paid, due: Math.max(0, m.final_price + m.admission_fee - paid), discount: Math.max(0, m.list_price - m.final_price) };
  });
}

const newestFirst = (a: { sent_at: string }, b: { sent_at: string }) => b.sent_at.localeCompare(a.sent_at);

export function summarize(data: GymData, today: string): MemberSummary[] {
  const views = viewMemberships(data.memberships, data.payments);
  const byMember = new Map<string, MembershipView[]>();
  for (const v of views) {
    const list = byMember.get(v.member_id) ?? [];
    list.push(v);
    byMember.set(v.member_id, list);
  }
  const remindersBy = new Map<string, Reminder[]>();
  for (const r of data.reminders) {
    const list = remindersBy.get(r.member_id) ?? [];
    list.push(r);
    remindersBy.set(r.member_id, list);
  }

  return data.members.map((member) => {
    const memberships = (byMember.get(member.id) ?? []).sort(
      (a, b) => b.end_date.localeCompare(a.end_date) || b.created_at.localeCompare(a.created_at),
    );
    const latest = memberships[0] ?? null;
    const daysLeft = latest ? diffDays(today, latest.end_date) : null;
    let status: Status = "none";
    if (member.left_on) status = "left";
    else if (latest && daysLeft !== null) status = daysLeft < 0 ? "expired" : daysLeft <= EXPIRING_WINDOW ? "expiring" : "active";
    const reminders = (remindersBy.get(member.id) ?? []).sort(newestFirst);
    return {
      member,
      latest,
      memberships,
      status,
      daysLeft,
      due: memberships.reduce((n, m) => n + m.due, 0),
      paidTotal: memberships.reduce((n, m) => n + m.paid, 0),
      lastRenewalReminder:
        (latest && reminders.find((r) => r.membership_id === latest.id && (r.kind === "expiring" || r.kind === "expired"))) || null,
      lastDuesReminder: reminders.find((r) => r.kind === "dues") ?? null,
    };
  });
}

/** Everything a page needs, for today (India time). */
export async function getGym(today: string) {
  const { gym, session } = await requireGym();
  const data = await loadGym(gym.id);
  const summaries = summarize(data, today);
  return { gym: withDefaults(gym), session, ...data, summaries };
}

// ---------------- reminders ----------------

/** Which renewal message fits this member today, if any. */
export function renewalKind(s: MemberSummary): Extract<ReminderKind, "expiring" | "expired"> | null {
  if (!s.latest || s.status === "left" || s.daysLeft === null) return null;
  return s.daysLeft < 0 ? "expired" : "expiring";
}

/** Ending soonest first (today, tomorrow...), then the ones that ended most recently. */
export const renewalOrder = (s: MemberSummary) => {
  const d = s.daysLeft ?? 0;
  return d >= 0 ? d : 1000 - d;
};

/** Members whose reminder should go out today and has not gone yet. */
export function reminderQueue(summaries: MemberSummary[], gym: Gym, today: string) {
  const renewals = summaries.filter((s) => {
    if (s.status === "left" || !s.latest || s.daysLeft === null) return false;
    if (s.daysLeft >= 0 && s.daysLeft <= gym.reminder_days) return !s.lastRenewalReminder || s.lastRenewalReminder.kind !== "expiring";
    if (s.daysLeft < 0 && s.daysLeft >= -EXPIRED_FOLLOW_UP_DAYS) return !s.lastRenewalReminder || s.lastRenewalReminder.kind !== "expired";
    return false;
  });
  // Dues: once a week at most.
  const dues = summaries.filter(
    (s) => s.status !== "left" && s.due > 0 && (!s.lastDuesReminder || diffDays(istDate(s.lastDuesReminder.sent_at), today) >= 7),
  );
  return {
    renewals: renewals.sort((a, b) => renewalOrder(a) - renewalOrder(b)),
    dues: dues.sort((a, b) => b.due - a.due),
  };
}

function baseVars(s: MemberSummary, gym: Gym): Record<string, string> {
  const first = s.member.name.trim().split(/\s+/)[0] || s.member.name;
  return {
    name: first,
    gym: gym.name,
    gym_phone: fmtPhone(gym.phone || gym.whatsapp_phone),
    plan: s.latest?.plan_name ?? "",
    end_date: fmtDate(s.latest?.end_date),
    days_left: s.daysLeft === null ? "" : daysLeftHinglish(s.daysLeft),
    dues: inr(s.due),
  };
}

/** The ready-to-send WhatsApp link for a member. */
export function messageLink(kind: ReminderKind, s: MemberSummary, gym: Gym, payment?: Payment): string {
  const vars = baseVars(s, gym);
  if (payment) {
    const m = s.memberships.find((x) => x.id === payment.membership_id);
    Object.assign(vars, {
      amount: inr(payment.amount),
      mode: payModeLabel(payment.mode),
      paid_on: fmtDate(payment.paid_on),
      receipt_no: String(payment.receipt_no),
      plan: m?.plan_name ?? vars.plan,
      end_date: fmtDate(m?.end_date ?? s.latest?.end_date),
    });
  }
  const template = { expiring: gym.expiring_tpl, expired: gym.expired_tpl, dues: gym.dues_tpl, receipt: gym.receipt_tpl }[kind];
  return waLink(s.member.phone, fillTemplate(template, vars));
}
