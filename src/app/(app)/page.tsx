import Link from "next/link";
import { BellRing, Search } from "@/components/icons";
import { DuesRow, RenewalRow } from "@/components/member-rows";
import { Avatar, Empty, Panel, Figure, Figures } from "@/components/ui";
import { EXPIRED_FOLLOW_UP_DAYS, birthdays, enquiriesDue, getGym, notComing, reminderQueue, renewalOrder } from "@/lib/data";
import { addDays, fmtDay, fmtShort, istDate, monthStart, todayIST } from "@/lib/dates";
import { FIELD, SMALL, SMALL_PRIMARY } from "@/lib/look";
import { inr } from "@/lib/money";
import { payModeLabel } from "@/lib/types";

export const metadata = { title: "Home" };

/** Mon, Tue… for a date like 2026-12-27. */
const weekday = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" });

/** Jan, Feb… for a date like 2026-12-27. */
const monthName = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" }).slice(0, 3);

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
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(today, i - 6);
    return { day, got: payments.filter((p) => p.paid_on === day).reduce((n, p) => n + p.amount, 0) };
  });
  const weekTop = Math.max(...week.map((d) => d.got), 1);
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
  const recent = [...payments].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 4);

  return (
    <>
      <section className="mb-3 flex items-center gap-3 sm:mb-5">
        <h1 className="flex shrink-0 items-center gap-3" aria-label={fmtDay(today)}>
          {/* Today, as a leaf from a wall calendar. */}
          <span className="flex size-[50px] flex-col overflow-hidden rounded-[14px] border border-line text-center">
            <span className="bg-ink py-[3px] text-[11px] font-semibold leading-none text-white">{monthName(today)}</span>
            <span className="flex flex-1 items-center justify-center font-display text-[21px] font-bold leading-none text-navy">{Number(today.slice(8))}</span>
          </span>
          <span className="hidden font-display text-[22px] font-semibold text-ink sm:block">{fmtDay(today).split(" ")[0]}</span>
        </h1>
        <form action="/members" className="relative min-w-0 flex-1 sm:ml-auto sm:max-w-[320px]">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
          <input name="q" className={`${FIELD} !rounded-full !pl-11`} placeholder="Search name or phone" aria-label="Find a member" />
        </form>
      </section>
        <Figures slim cols="grid-cols-3">
          <Figure label="Fees due" alert={duesTotal > 0 ? "red" : undefined} value={inr(duesTotal)} sub={`${withDues.length} member${withDues.length === 1 ? "" : "s"}`} tone={duesTotal ? "warn" : "plain"} href="/members?status=dues" />
          <Figure label="Today" alert={paidToday.some((p) => p.amount > 0) ? "green" : undefined} value={inr(paidToday.reduce((n, p) => n + p.amount, 0))} sub={`${paidToday.length} payment${paidToday.length === 1 ? "" : "s"}`} href="/payments?range=today" />
          <Figure label="This month" value={inr(paidMonth.reduce((n, p) => n + p.amount, 0))} sub={`${joinedMonth} joined`} href="/payments" />
        </Figures>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Link href={`/payments?range=custom&from=${week[0]!.day}&to=${today}`} className="block rounded-[28px] border border-line px-4 py-3 transition-colors hover:bg-paper sm:px-6 sm:py-4">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[14px] font-semibold text-slate-600">Last 7 days</span>
            <span className="font-display text-[18px] font-semibold text-navy">{inr(week.reduce((n, d) => n + d.got, 0))}</span>
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1.5 sm:gap-3">
            {week.map((d) => (
              <div key={d.day} className="flex h-[84px] min-w-0 flex-col items-center justify-end">
                <span className="text-[11px] font-semibold text-navy">{d.got > 0 ? inr(d.got) : ""}</span>
                <span className={`mt-1 w-full max-w-10 rounded-[8px] ${d.day === today ? "bg-ink" : d.got ? "bg-[#5aa9ff]" : "bg-slate-200"}`} style={{ height: d.got ? Math.max(8, (d.got / weekTop) * 44) : 4 }} />
                <span className={`mt-1.5 text-[12px] ${d.day === today ? "font-semibold text-ink" : "text-slate-500"}`}>{weekday(d.day)}</span>
              </div>
            ))}
          </div>
        </Link>
        <div className="flex flex-col lg:justify-between">
      <Figures cols="grid-cols-3">
        <Figure label="Active" value={active.length} href="/members?status=active" />
        <Figure label="Ending soon" value={expiring.length} tone={expiring.length ? "warn" : "plain"} href="/members?status=expiring" />
        <Figure label="Expired" value={expired.length} tone={expired.length ? "bad" : "plain"} href="/members?status=expired" />
      </Figures>
      {queue.renewals.length > 0 && (
        <Link href="/reminders" className="mt-3 flex items-center gap-3 rounded-[28px] bg-accent-tint py-2 pl-4 pr-4 text-ink transition-colors hover:bg-accent sm:pl-6">
          <BellRing size={20} />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold leading-snug">
              {queue.renewals.length} renewal{queue.renewals.length === 1 ? "" : "s"} to remind today
            </span>
          </span>
          <span className={`${SMALL_PRIMARY} shrink-0`}>Open</span>
        </Link>
      )}

        </div>
      </div>

      {plans.length === 0 && (
        <p className="mt-4 rounded-2xl bg-accent-tint px-4 py-3 text-[15px] text-accent-dim">
          Start by adding your plans and prices on the <Link href="/plans" className="font-semibold underline">Plans</Link> page.
        </p>
      )}

      <div>
        {more.length > 0 && (
          <div className="mt-3">
            <Figures plain cols={cols}>
              {more.map((x) => (
                <Figure key={x.label} {...x} />
              ))}
            </Figures>
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-8 xl:grid-cols-[1.25fr_1fr] xl:gap-12">
        <Panel bare title="Renewals due" count={renewals.length} actions={<Link href="/reminders" className={SMALL}>Reminder list</Link>}>
          {renewals.length === 0 ? (
            <Empty art="done" title="No renewals due" />
          ) : (
            <ul>
              {renewals.slice(0, 5).map((s) => (
                <RenewalRow key={s.member.id} s={s} gym={gym} plans={plans} today={today} />
              ))}
            </ul>
          )}
          {renewals.length > 5 && (
            <Link href="/members" className="block border-t border-line px-5 py-3 text-center text-[14px] font-semibold text-accent-dim hover:bg-accent-tint">
              See more in Members
            </Link>
          )}
        </Panel>

        <div className="grid content-start gap-8">
          {withDues.length > 0 && <Panel bare title="Fees due" count={withDues.length}>
              <ul>
                {withDues.slice(0, 6).map((s) => (
                  <DuesRow key={s.member.id} s={s} gym={gym} today={today} />
                ))}
              </ul>
            {withDues.length > 6 && (
              <Link href="/members?status=dues" className="block border-t border-line px-5 py-3 text-center text-[14px] font-semibold text-accent-dim hover:bg-accent-tint">
                See all {withDues.length}
              </Link>
            )}
          </Panel>}

          <Panel bare title="Latest payments" actions={<Link href="/payments" className={SMALL}>All payments</Link>}>
            {recent.length === 0 ? (
              <Empty art="money" title="No payments yet" />
            ) : (
              <ul>
                {recent.map((p) => {
                  const m = memberName.get(p.member_id);
                  return (
                    <li key={p.id} className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-b-0">
                      <div className="flex min-w-0 items-center gap-3">
                        {m && <Avatar member={m} size={32} />}
                        <div className="min-w-0">
                          <Link href={m ? `/members/${m.id}` : "#"} className="block truncate text-[14px] font-semibold text-slate-900 hover:underline">
                            {m?.name ?? "Deleted member"}
                          </Link>
                          <div className="text-[14px] text-slate-500">
                            {fmtShort(p.paid_on)}, {payModeLabel(p.mode)}
                          </div>
                        </div>
                      </div>
                      <Link href={`/receipt/${p.id}`} className="shrink-0 text-right">
                        <span className="block font-semibold text-good">{inr(p.amount)}</span>
                        <span className="block text-[14px] text-accent-dim hover:underline">Receipt #{p.receipt_no}</span>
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
