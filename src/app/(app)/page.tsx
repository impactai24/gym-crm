import Link from "next/link";
import { BellRing, Search } from "@/components/icons";
import { LoadedBar } from "@/components/art";
import { DuesRow, RenewalRow } from "@/components/member-rows";
import { Avatar, Empty, Panel, Figure, Figures } from "@/components/ui";
import { EXPIRED_FOLLOW_UP_DAYS, birthdays, enquiriesDue, getGym, notComing, reminderQueue, renewalOrder } from "@/lib/data";
import { fmtDay, fmtShort, istDate, monthStart, todayIST } from "@/lib/dates";
import { FIELD } from "@/lib/look";
import { inr } from "@/lib/money";
import { payModeLabel } from "@/lib/types";

export const metadata = { title: "Home" };

export default async function Dashboard() {
  const today = todayIST();
  const { summaries, gym, payments, plans, members, enquiries, reminders } = await getGym(today);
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

  // The second strip: only what this gym uses, and only what needs a look today.
  const calls = enquiriesDue(enquiries, today).length;
  const cakes = birthdays(summaries, today);
  const toWish = cakes.filter((s) => !reminders.some((r) => r.kind === "birthday" && r.member_id === s.member.id && istDate(r.sent_at) === today)).length;
  const more = [
    ...(gym.attendance_on
      ? [
          { label: "Came today", value: present.filter((s) => s.cameToday).length, sub: "Mark attendance", href: "/attendance", tone: "plain" as const },
          { label: "Not coming", value: notComing(summaries).length, sub: "3 days or more", href: "/attendance?show=away", tone: notComing(summaries).length ? ("bad" as const) : ("plain" as const) },
        ]
      : []),
    ...(calls ? [{ label: "Enquiries", value: calls, sub: "To call today", href: "/enquiries", tone: "plain" as const }] : []),
    ...(cakes.length ? [{ label: "Birthdays", value: cakes.length, sub: toWish ? "Send a wish" : "Wished", href: "/reminders", tone: "plain" as const }] : []),
  ];
  const cols = ["", "grid-cols-1", "grid-cols-2", "grid-cols-3", "grid-cols-2 sm:grid-cols-4"][more.length]!;

  // Renewals to chase: ending within the week, or ended in the last 30 days and not renewed.
  const renewals = present
    .filter((s) => s.daysLeft !== null && (s.status === "expiring" || (s.status === "expired" && s.daysLeft >= -EXPIRED_FOLLOW_UP_DAYS)))
    .sort((a, b) => renewalOrder(a) - renewalOrder(b));

  const memberName = new Map(members.map((m) => [m.id, m]));
  const recent = [...payments].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 8);

  return (
    <>
      <section className="-mx-4 -mt-5 gym-lines gym-lines-below bg-accent text-white sm:mx-0 sm:mt-0 sm:overflow-hidden sm:rounded-2xl">
        <div className="grid gap-x-10 gap-y-4 px-4 pb-4 pt-2 sm:p-7 xl:grid-cols-[minmax(0,1fr)_minmax(0,470px)] xl:items-center">
          <div>
            <h1 className="font-display text-[28px] font-bold leading-[1.1] sm:text-[34px]">{fmtDay(today)}</h1>
            <p className="mt-1 text-[15px] text-white/80">
              {present.length} member{present.length === 1 ? "" : "s"}
            </p>
            <form action="/members" className="relative mt-4 max-w-md">
              <Search size={20} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600" />
              <input name="q" className={`${FIELD} h-12 !rounded-full border-white pl-11`} placeholder="Search member by name or phone" aria-label="Find a member" />
            </form>
          </div>
          <LoadedBar
            groups={[
              { label: "Active", count: active.length, href: "/members?status=active", colour: "green" },
              { label: "Ending soon", count: expiring.length, href: "/members?status=expiring", colour: "yellow" },
              { label: "Expired", count: expired.length, href: "/members?status=expired", colour: "red" },
            ]}
          />
        </div>
        {queue.renewals.length > 0 && (
          <Link href="/reminders" className="flex items-center gap-3 bg-plate-yellow px-4 py-3 text-navy hover:bg-[#F5B400] focus-visible:-outline-offset-2 sm:px-7">
            <BellRing size={24} />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold leading-snug">
                {queue.renewals.length} renewal reminder{queue.renewals.length === 1 ? "" : "s"} to send today
              </span>
              <span className="block text-[13px] leading-snug">Plans ending in {gym.reminder_days} days or already ended</span>
            </span>
            <span className="shrink-0 rounded-full bg-navy px-3.5 py-1.5 text-[13px] font-semibold text-white">Open</span>
          </Link>
        )}
      </section>

      {plans.length === 0 && (
        <p className="my-3 rounded-2xl bg-accent-tint px-4 py-3 text-[15px] text-accent-dim sm:mb-0 sm:mt-4">
          Start by adding your plans and prices on the <Link href="/plans" className="font-semibold underline">Plans</Link> page.
        </p>
      )}

      <div className="sm:mt-4">
        <Figures cols="grid-cols-3">
          <Figure label="Fees due" value={inr(duesTotal)} sub={`${withDues.length} member${withDues.length === 1 ? "" : "s"}`} tone={duesTotal ? "warn" : "plain"} href="/members?status=dues" />
          <Figure label="Today" value={inr(paidToday.reduce((n, p) => n + p.amount, 0))} sub={`${paidToday.length} payment${paidToday.length === 1 ? "" : "s"}`} href="/payments?range=today" />
          <Figure label="This month" value={inr(paidMonth.reduce((n, p) => n + p.amount, 0))} sub={`${joinedMonth} joined`} href="/payments" />
        </Figures>
        {more.length > 0 && (
          <div className="mt-px sm:mt-3">
            <Figures cols={cols}>
              {more.map((x) => (
                <Figure key={x.label} {...x} />
              ))}
            </Figures>
          </div>
        )}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.25fr_1fr]">
        <Panel title="Renewals due" count={renewals.length} actions={<Link href="/reminders" className="text-[13px] font-semibold text-accent-dim hover:underline">Reminder list</Link>}>
          {renewals.length === 0 ? (
            <Empty art="done" title="No renewals due" sub="Nobody's plan ends in the next 7 days." />
          ) : (
            <ul>
              {renewals.slice(0, 12).map((s) => (
                <RenewalRow key={s.member.id} s={s} gym={gym} plans={plans} today={today} />
              ))}
            </ul>
          )}
          {renewals.length > 12 && (
            <Link href="/members?status=expiring" className="block border-t border-line px-5 py-3 text-center text-[13px] font-semibold text-accent-dim hover:bg-accent-tint">
              See all {renewals.length}
            </Link>
          )}
        </Panel>

        <div className="grid content-start gap-4">
          <Panel title="Fees due" count={withDues.length}>
            {withDues.length === 0 ? (
              <Empty art="done" title="No fees due" sub="Everyone has paid in full." />
            ) : (
              <ul>
                {withDues.slice(0, 6).map((s) => (
                  <DuesRow key={s.member.id} s={s} gym={gym} today={today} />
                ))}
              </ul>
            )}
            {withDues.length > 6 && (
              <Link href="/members?status=dues" className="block border-t border-line px-5 py-3 text-center text-[13px] font-semibold text-accent-dim hover:bg-accent-tint">
                See all {withDues.length}
              </Link>
            )}
          </Panel>

          <Panel title="Latest payments" actions={<Link href="/payments" className="text-[13px] font-semibold text-accent-dim hover:underline">All payments</Link>}>
            {recent.length === 0 ? (
              <Empty art="money" title="No payments yet" />
            ) : (
              <ul>
                {recent.map((p) => {
                  const m = memberName.get(p.member_id);
                  return (
                    <li key={p.id} className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5 sm:px-5 last:border-b-0">
                      <div className="flex min-w-0 items-center gap-3">
                        {m && <Avatar member={m} size={32} />}
                        <div className="min-w-0">
                          <Link href={m ? `/members/${m.id}` : "#"} className="block truncate text-[13px] font-semibold text-slate-900 hover:underline">
                            {m?.name ?? "Deleted member"}
                          </Link>
                          <div className="text-[13px] text-slate-500">
                            {fmtShort(p.paid_on)}, {payModeLabel(p.mode)}
                          </div>
                        </div>
                      </div>
                      <Link href={`/receipt/${p.id}`} className="shrink-0 text-right">
                        <span className="block font-semibold text-good">{inr(p.amount)}</span>
                        <span className="block text-[13px] text-accent-dim hover:underline">Receipt #{p.receipt_no}</span>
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
