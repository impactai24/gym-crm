import Link from "next/link";
import { Phone } from "lucide-react";
import { messageLink, renewalKind, type MemberSummary } from "@/lib/data";
import { daysLeftLabel, fmtShort, istDate } from "@/lib/dates";
import { inr } from "@/lib/money";
import { fmtPhone } from "@/lib/phone";
import type { Gym, Plan } from "@/lib/types";
import { CollectButton, RenewButton, WhatsAppButton } from "./actions-ui";
import { Avatar, Pill } from "./ui";

/* One member per row, with the buttons that act on them. The dashboard and the reminders page share these. */

export const lite = (s: MemberSummary) => ({ id: s.member.id, name: s.member.name, phone: s.member.phone });
export const latestLite = (s: MemberSummary) =>
  s.latest ? { id: s.latest.id, plan_id: s.latest.plan_id, quantity: s.latest.quantity, end_date: s.latest.end_date } : null;
export const duesLite = (s: MemberSummary) =>
  s.memberships
    .filter((m) => m.due > 0)
    .sort((a, b) => a.start_date.localeCompare(b.start_date))
    .map((m) => ({ id: m.id, plan_name: m.plan_name, end_date: m.end_date, due: m.due }));

function Who({ s }: { s: MemberSummary }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar member={s.member} />
      <div className="min-w-0">
        <Link href={`/members/${s.member.id}`} className="block truncate font-semibold text-slate-900 hover:text-accent-dim hover:underline">
          {s.member.name}
        </Link>
        <a href={`tel:+91${s.member.phone}`} className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-accent-dim">
          <Phone size={11} /> {fmtPhone(s.member.phone)}
        </a>
      </div>
    </div>
  );
}

export function RenewalRow({ s, gym, plans, today }: { s: MemberSummary; gym: Gym; plans: Plan[]; today: string }) {
  const kind = renewalKind(s);
  const d = s.daysLeft ?? 0;
  const tone = d < 0 ? "bad" : d <= 1 ? "orange" : "warn";
  const reminded = s.lastRenewalReminder;
  return (
    <li className="flex flex-col gap-3 border-b border-navy/[0.05] px-5 py-3.5 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
        <Who s={s} />
        <div className="shrink-0 text-right">
          <Pill tone={tone}>{daysLeftLabel(d)}</Pill>
          <div className="mt-1 text-xs text-slate-500">
            {s.latest?.plan_name} · {fmtShort(s.latest?.end_date)}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:w-[300px] sm:justify-end">
        {reminded && <span className="text-[11px] font-medium text-good">✓ Reminded {fmtShort(istDate(reminded.sent_at))}</span>}
        {kind && (
          <WhatsAppButton
            href={messageLink(kind, s, gym)}
            memberId={s.member.id}
            membershipId={s.latest?.id ?? null}
            kind={kind}
            label={reminded ? "Again" : "Remind"}
            sentLabel="Sent"
          />
        )}
        <RenewButton member={lite(s)} latest={latestLite(s)} oldDue={s.due} plans={plans} today={today} />
      </div>
    </li>
  );
}

export function DuesRow({ s, gym, today }: { s: MemberSummary; gym: Gym; today: string }) {
  return (
    <li className="flex flex-col gap-3 border-b border-navy/[0.05] px-5 py-3.5 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
        <Who s={s} />
        <div className="shrink-0 text-right">
          <div className="font-display text-[17px] font-bold text-amber-700">{inr(s.due)}</div>
          <div className="text-xs text-slate-500">due{s.lastDuesReminder ? ` · reminded ${fmtShort(istDate(s.lastDuesReminder.sent_at))}` : ""}</div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:w-[300px] sm:justify-end">
        <WhatsAppButton href={messageLink("dues", s, gym)} memberId={s.member.id} membershipId={null} kind="dues" label="Remind" sentLabel="Sent" />
        <CollectButton member={lite(s)} dues={duesLite(s)} today={today} />
      </div>
    </li>
  );
}

