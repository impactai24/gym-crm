import "server-only";
import { cache } from "react";
import { gymStore } from "./store";
import { requireGym } from "./auth";
import { addDays, daysLeftHinglish, diffDays, fmtDate, istDate, todayIST } from "./dates";
import { inr } from "./money";
import { fmtPhone } from "./phone";
import type { Status } from "./status";
import { fillTemplate, waLink } from "./whatsapp";
import {
  DEFAULT_TEMPLATES,
  payModeLabel,
  type Attendance,
  type Enquiry,
  type Gym,
  type Member,
  type Membership,
  type Payment,
  type Plan,
  type PlanChange,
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

/** Attendance is read for this many days back: enough to see who has stopped coming. */
export const VISIT_WINDOW = 120;
/** A member on a running plan who has not come for this many days is "not coming". */
export const AWAY_DAYS = 3;

/** One gym's data, read once per request. Only this gym's rows: gymStore filters every read by gym_id. */
export const loadGym = cache(async (gymId: string) => {
  const db = gymStore(gymId);
  const today = todayIST();
  const [plans, members, memberships, payments, reminders, visits, changes, enquiries] = await Promise.all([
    db.all<Plan>("gym_plans"),
    db.all<Member>("gym_members"),
    db.all<Membership>("gym_memberships"),
    db.all<Payment>("gym_payments"),
    db.all<Reminder>("gym_reminders"),
    db.between<Attendance>("gym_attendance", "day", addDays(today, -VISIT_WINDOW), today),
    db.all<PlanChange>("gym_plan_changes"),
    db.all<Enquiry>("gym_enquiries"),
  ]);
  return { plans, members, memberships, payments, reminders, visits, changes, enquiries };
});

/** An empty message box means "use the standard wording". */
export function withDefaults(gym: Gym): Gym {
  const out = { ...gym };
  for (const k of ["expiring_tpl", "expired_tpl", "dues_tpl", "receipt_tpl", "absent_tpl", "birthday_tpl"] as const) {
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
  lastAbsentReminder: Reminder | null;
  /** When one of their plans was last moved (days added or cut, a pause, another plan). */
  lastChangeAt: string | null;
  /** The pause running today, if any. */
  pause: PlanChange | null;
  /** Came today. */
  cameToday: boolean;
  lastVisit: string | null;
  /** Days since they last came; only counted while a plan is running and not paused. Null = not counted. */
  daysAway: number | null;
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

  const lastVisitBy = new Map<string, string>();
  // Before a gym's first marked day nobody can be "absent", so the count never starts earlier than that.
  let firstDay = today;
  for (const v of data.visits) {
    if (v.day > (lastVisitBy.get(v.member_id) ?? "")) lastVisitBy.set(v.member_id, v.day);
    if (v.day < firstDay) firstDay = v.day;
  }
  const pausesBy = new Map<string, PlanChange[]>();
  const lastChangeBy = new Map<string, string>();
  for (const c of data.changes) {
    if (c.kind === "pause") pausesBy.set(c.member_id, [...(pausesBy.get(c.member_id) ?? []), c]);
    const last = lastChangeBy.get(c.member_id);
    if (!last || Date.parse(c.created_at) > Date.parse(last)) lastChangeBy.set(c.member_id, c.created_at);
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
    const pauses = pausesBy.get(member.id) ?? [];
    const pause = pauses.find((p) => p.from_date! <= today && p.to_date! >= today) ?? null;
    const lastVisit = lastVisitBy.get(member.id) ?? null;
    let daysAway: number | null = null;
    const running = memberships.filter((m) => m.start_date <= today && m.end_date >= today);
    if (!member.left_on && running.length && !pause && data.visits.length) {
      // Counted from the last visit, or from when they could first have come: joining, the plan's start, the end of a pause.
      // Plans renewed without a gap count as one, so a renewal does not hide someone who stopped coming.
      let start = running.map((m) => m.start_date).sort()[0]!;
      for (const m of memberships) if (m.start_date < start && addDays(m.end_date, 1) >= start) start = m.start_date;
      const from = [lastVisit ?? "", lastVisit ? "" : member.joined_on, start, firstDay, ...pauses.filter((p) => p.to_date! < today).map((p) => p.to_date!)].sort().at(-1)!;
      daysAway = Math.max(0, diffDays(from, today));
    }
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
      lastAbsentReminder: reminders.find((r) => r.kind === "absent" && (!lastVisit || istDate(r.sent_at) >= lastVisit)) ?? null,
      lastChangeAt: lastChangeBy.get(member.id) ?? null,
      pause,
      cameToday: lastVisit === today,
      lastVisit,
      daysAway,
    };
  });
}

/** Everything a page needs, for today (India time). */
export async function getGym(today: string) {
  const { gym, session } = await requireGym();
  const loaded = await loadGym(gym.id);
  // Attendance switched off in Settings: no screen sees any visits, so nobody is counted as absent.
  const data = gym.attendance_on ? loaded : { ...loaded, visits: [] };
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

/**
 * Has this member already been told about the end date they have now? A reminder about an older end date
 * does not count: days added, a pause or an edited date means they must be reminded again near the new one.
 */
function alreadyReminded(s: MemberSummary, kind: "expiring" | "expired", gym: Gym): boolean {
  const r = s.lastRenewalReminder;
  if (!r || !s.latest || r.kind !== kind) return false;
  if (s.lastChangeAt && Date.parse(s.lastChangeAt) > Date.parse(r.sent_at)) return false;
  const sentOn = istDate(r.sent_at);
  // Catches an end date typed in by hand, which leaves no change behind. Home offers "Remind" from EXPIRING_WINDOW days before.
  return kind === "expired" ? sentOn > s.latest.end_date : sentOn >= addDays(s.latest.end_date, -Math.max(gym.reminder_days, EXPIRING_WINDOW));
}

/** Members whose reminder should go out today and has not gone yet. */
export function reminderQueue(summaries: MemberSummary[], gym: Gym, today: string) {
  const renewals = summaries.filter((s) => {
    if (s.status === "left" || !s.latest || s.daysLeft === null) return false;
    if (s.daysLeft >= 0 && s.daysLeft <= gym.reminder_days) return !alreadyReminded(s, "expiring", gym);
    if (s.daysLeft < 0 && s.daysLeft >= -EXPIRED_FOLLOW_UP_DAYS) return !alreadyReminded(s, "expired", gym);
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

/** Members on a running plan who have stopped coming, longest away first. */
export const notComing = (summaries: MemberSummary[]) =>
  summaries.filter((s) => s.daysAway !== null && s.daysAway >= AWAY_DAYS).sort((a, b) => b.daysAway! - a.daysAway!);

/** Members whose plan covers today (paused ones are not expected). */
export const expectedToday = (summaries: MemberSummary[], today: string) =>
  summaries.filter((s) => s.status !== "left" && !s.pause && s.memberships.some((m) => m.start_date <= today && m.end_date >= today));

/** Whose birthday it is today. */
export const birthdays = (summaries: MemberSummary[], today: string) => summaries.filter((s) => s.status !== "left" && s.member.dob?.slice(5) === today.slice(5));

/** Open enquiries to call today, or that should have been called already. */
export const enquiriesDue = (enquiries: Enquiry[], today: string) => enquiries.filter((e) => e.status === "open" && (!e.follow_up_on || e.follow_up_on <= today));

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
    days_away: s.daysAway === null ? "" : String(s.daysAway),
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
  const template = { expiring: gym.expiring_tpl, expired: gym.expired_tpl, dues: gym.dues_tpl, receipt: gym.receipt_tpl, absent: gym.absent_tpl, birthday: gym.birthday_tpl }[kind];
  return waLink(s.member.phone, fillTemplate(template, vars));
}
