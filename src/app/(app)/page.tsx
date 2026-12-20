import Link from "next/link";
import { AlarmClock, BellRing, CalendarX2, IndianRupee, Search, UserCheck, UserPlus, Wallet } from "lucide-react";
import { DuesRow, RenewalRow } from "@/components/member-rows";
import { Avatar, Empty, PageHead, Panel, Tile } from "@/components/ui";
import { EXPIRED_FOLLOW_UP_DAYS, getGym, reminderQueue, renewalOrder } from "@/lib/data";
import { fmtDate, fmtShort, monthStart, todayIST } from "@/lib/dates";
import { FIELD, ORANGE } from "@/lib/look";
import { inr } from "@/lib/money";
import { payModeLabel } from "@/lib/types";

export const metadata = { title: "Home" };

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default async function Dashboard() {
  const today = todayIST();
  const { summaries, gym, payments, plans, members } = await getGym(today);
  const month = monthStart(today);

  const present = summaries.filter((s) => s.status !== "left");
  const active = present.filter((s) => s.status === "active" || s.status === "expiring");
  const expiring = present.filter((s) => s.status === "expiring");
  const expired = present.filter((s) => s.status === "expired");
  const withDues = present.filter((s) => s.due > 0).sort((a, b) => b.due - a.due);
  const duesTotal = withDues.reduce((n, s) => n + s.due, 0);
  const paidToday = payments.filter((p) => p.paid_on === today);
  const paidMonth = payments.filter((p) => p.paid_on >= month && p.paid_on <= today);
  const joinedMonth = members.filter((m) => m.joined_on >= month && m.joined_on <= today).length;
  const queue = reminderQueue(summaries, gym, today);

  // Renewals to chase: ending within the week, or ended in the last 30 days and not renewed.
  const renewals = present
    .filter((s) => s.daysLeft !== null && (s.status === "expiring" || (s.status === "expired" && s.daysLeft >= -EXPIRED_FOLLOW_UP_DAYS)))
    .sort((a, b) => renewalOrder(a) - renewalOrder(b));

  const memberName = new Map(members.map((m) => [m.id, m]));
  const recent = [...payments].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 8);

  return (
    <>
      <PageHead
        title={greeting()}
        sub={`${gym.name} · ${fmtDate(today)}`}
        actions={
          <Link href="/members/new" className={`${ORANGE} hidden lg:inline-flex`}>
            <UserPlus size={16} /> New admission
          </Link>
        }
      />

      {plans.length === 0 && (
        <p className="mb-5 rounded-2xl bg-sky-50 px-5 py-4 text-sm text-accent-dim ring-1 ring-sky-200">
          Start by adding your plans and prices on the <Link href="/plans" className="font-semibold underline">Plans</Link> page.
        </p>
      )}
      <form action="/members" className="relative mb-5">
        <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input name="q" className={`${FIELD} h-12 pl-10`} placeholder="Search member by name or phone" aria-label="Find a member" />
      </form>

      {queue.renewals.length > 0 && (
        <Link
          href="/reminders"
          className="mb-5 flex items-center justify-between gap-3 rounded-[20px] bg-gradient-to-r from-brand-orange to-amber-500 px-5 py-4 text-white shadow-[0_18px_40px_-22px_rgba(234,88,12,0.9)] transition hover:brightness-105"
        >
          <span className="flex items-center gap-3">
            <BellRing size={22} />
            <span>
              <span className="block font-semibold">
                {queue.renewals.length} WhatsApp reminder{queue.renewals.length === 1 ? "" : "s"} to send today
              </span>
              <span className="block text-xs text-white/85">Plans ending in {gym.reminder_days} days or already ended</span>
            </span>
          </span>
          <span className="rounded-xl bg-white/20 px-3 py-1.5 text-xs font-semibold">Open</span>
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <Tile label="Active members" value={active.length} sub={`${present.length} in all`} icon={UserCheck} tone="good" href="/members?status=active" />
        <Tile label="Expiring in 7 days" value={expiring.length} sub="Renew them in time" icon={AlarmClock} tone={expiring.length ? "warn" : "plain"} href="/members?status=expiring" />
        <Tile label="Expired" value={expired.length} sub="Not renewed yet" icon={CalendarX2} tone={expired.length ? "bad" : "plain"} href="/members?status=expired" />
        <Tile label="Fees due" value={inr(duesTotal)} sub={`${withDues.length} member${withDues.length === 1 ? "" : "s"}`} icon={Wallet} tone={duesTotal ? "orange" : "plain"} href="/members?status=dues" />
        <Tile label="Collected today" value={inr(paidToday.reduce((n, p) => n + p.amount, 0))} sub={`${paidToday.length} payment${paidToday.length === 1 ? "" : "s"}`} icon={IndianRupee} tone="brand" href="/payments?range=today" />
        <Tile label="This month" value={inr(paidMonth.reduce((n, p) => n + p.amount, 0))} sub={`${joinedMonth} new admission${joinedMonth === 1 ? "" : "s"}`} icon={IndianRupee} href="/payments" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.25fr_1fr]">
        <Panel title="Renewals due" count={renewals.length} actions={<Link href="/reminders" className="text-xs font-semibold text-accent-dim hover:underline">Reminder list</Link>}>
          {renewals.length === 0 ? (
            <Empty icon={AlarmClock} title="No renewals due" sub="Nobody's plan ends in the next 7 days." />
          ) : (
            <ul>
              {renewals.slice(0, 12).map((s) => (
                <RenewalRow key={s.member.id} s={s} gym={gym} plans={plans} today={today} />
              ))}
            </ul>
          )}
          {renewals.length > 12 && (
            <Link href="/members?status=expiring" className="block border-t border-navy/[0.05] px-5 py-3 text-center text-xs font-semibold text-accent-dim hover:bg-sky-50">
              See all {renewals.length}
            </Link>
          )}
        </Panel>

        <div className="grid content-start gap-4">
          <Panel title="Fees due" count={withDues.length}>
            {withDues.length === 0 ? (
              <Empty icon={Wallet} title="No fees due" sub="Everyone has paid in full." />
            ) : (
              <ul>
                {withDues.slice(0, 6).map((s) => (
                  <DuesRow key={s.member.id} s={s} gym={gym} today={today} />
                ))}
              </ul>
            )}
            {withDues.length > 6 && (
              <Link href="/members?status=dues" className="block border-t border-navy/[0.05] px-5 py-3 text-center text-xs font-semibold text-accent-dim hover:bg-sky-50">
                See all {withDues.length}
              </Link>
            )}
          </Panel>

          <Panel title="Latest payments" actions={<Link href="/payments" className="text-xs font-semibold text-accent-dim hover:underline">All payments</Link>}>
            {recent.length === 0 ? (
              <Empty icon={IndianRupee} title="No payments yet" />
            ) : (
              <ul>
                {recent.map((p) => {
                  const m = memberName.get(p.member_id);
                  return (
                    <li key={p.id} className="flex items-center justify-between gap-3 border-b border-navy/[0.05] px-5 py-2.5 last:border-b-0">
                      <div className="flex min-w-0 items-center gap-3">
                        {m && <Avatar member={m} size={32} />}
                        <div className="min-w-0">
                          <Link href={m ? `/members/${m.id}` : "#"} className="block truncate text-[13px] font-semibold text-slate-900 hover:underline">
                            {m?.name ?? "Deleted member"}
                          </Link>
                          <div className="text-xs text-slate-500">
                            {fmtShort(p.paid_on)} · {payModeLabel(p.mode)}
                          </div>
                        </div>
                      </div>
                      <Link href={`/receipt/${p.id}`} className="shrink-0 text-right">
                        <span className="block font-semibold text-good">+{inr(p.amount)}</span>
                        <span className="block text-[11px] text-accent-dim hover:underline">Receipt #{p.receipt_no}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>

    </>
  );
}
