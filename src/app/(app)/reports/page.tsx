import Link from "next/link";
import { Download } from "@/components/icons";
import { RangeTabs } from "@/components/range-tabs";
import { Avatar, Empty, Figure, Figures, PageHead, Panel, TABLE, TD, TH } from "@/components/ui";
import { getGym } from "@/lib/data";
import { addDays, diffDays, fmtDate, istDate, todayIST } from "@/lib/dates";
import { SECONDARY } from "@/lib/look";
import { inr } from "@/lib/money";
import { lastMonths, rangeLabel, resolveRange, type RangeParams } from "@/lib/ranges";
import { gymStore } from "@/lib/store";
import { PAY_MODES, type Attendance, type Expense } from "@/lib/types";

export const metadata = { title: "Reports" };

const MONTH = new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: "UTC" });
const HOUR = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Kolkata" });
const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`;
const sum = (list: { amount: number }[]) => list.reduce((n, x) => n + x.amount, 0);
const LOST_ROWS = 15;

export default async function ReportsPage({ searchParams }: { searchParams: Promise<RangeParams> }) {
  const today = todayIST();
  const r = resolveRange(await searchParams, today);
  const { gym, payments, members, memberships, summaries } = await getGym(today);
  const db = gymStore(gym.id);
  const months = lastMonths(today, 6);
  const [allExpenses, visits] = await Promise.all([
    db.between<Expense>("gym_expenses", "spent_on", r.from < months[0]!.from ? r.from : months[0]!.from, r.to > today ? r.to : today),
    gym.attendance_on ? db.between<Attendance>("gym_attendance", "day", r.from, r.to) : Promise.resolve([] as Attendance[]),
  ]);
  const inside = (d: string, x: { from: string; to: string } = r) => d >= x.from && d <= x.to;

  // Money
  const paid = payments.filter((p) => inside(p.paid_on));
  const spent = allExpenses.filter((e) => inside(e.spent_on));
  const collected = sum(paid);
  const cost = sum(spent);
  const byMonth = months.map((m) => {
    const got = sum(payments.filter((p) => inside(p.paid_on, m)));
    const out = sum(allExpenses.filter((e) => inside(e.spent_on, m)));
    return { name: MONTH.format(new Date(`${m.from}T00:00:00Z`)), got, out };
  });
  const top = Math.max(1, ...byMonth.flatMap((m) => [m.got, m.out]));
  const modes = PAY_MODES.map((m) => ({ label: m.label, value: sum(paid.filter((p) => p.mode === m.value)) })).filter((m) => m.value > 0);
  const costs = group(spent.map((e) => [e.category, e.amount]));

  // Members
  const joined = members.filter((m) => inside(m.joined_on)).length;
  const sold = memberships.filter((m) => inside(istDate(m.created_at)));
  const bySummary = new Map(summaries.map((s) => [s.member.id, s]));
  // Plans that ran out in this period. A member who has any plan ending later has renewed.
  const ended = memberships.filter((m) => inside(m.end_date) && m.end_date < today);
  const renewed = ended.filter((m) => bySummary.get(m.member_id)?.memberships.some((x) => x.end_date > m.end_date));
  const lost = ended.filter((m) => !renewed.includes(m)).sort((a, b) => b.end_date.localeCompare(a.end_date));
  const rate = ended.length ? Math.round((renewed.length / ended.length) * 100) : null;
  const plans = new Map<string, { count: number; amount: number }>();
  for (const m of sold) {
    const x = plans.get(m.plan_name) ?? { count: 0, amount: 0 };
    plans.set(m.plan_name, { count: x.count + 1, amount: x.amount + m.final_price });
  }
  const planRows = [...plans].sort((a, b) => b[1].amount - a[1].amount);

  // Attendance
  const dayCount = new Set(visits.map((v) => v.day)).size;
  // The hour is only known for marks made on the day itself.
  const hours = new Map<number, number>();
  for (const v of visits) {
    if (istDate(v.created_at) !== v.day) continue;
    const h = Number(HOUR.format(new Date(v.created_at)));
    hours.set(h, (hours.get(h) ?? 0) + 1);
  }
  const perMember = group(visits.map((v) => [v.member_id, 1]));
  const files = [
    { kind: "members", label: "Members" },
    { kind: "payments", label: "Payments" },
    { kind: "expenses", label: "Expenses" },
    ...(gym.attendance_on ? [{ kind: "attendance", label: "Attendance" }] : []),
  ];

  return (
    <>
      <PageHead title="Reports" art="reports" sub={rangeLabel(r)} />
      <RangeTabs path="/reports" r={r} today={today} />

      <Figures cols="grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
        <Figure label="Collected" value={inr(collected)} sub={`${paid.length} payment${paid.length === 1 ? "" : "s"}`} href={`/payments?range=custom&from=${r.from}&to=${r.to}`} />
        <Figure label="Spent" value={inr(cost)} sub={`${spent.length} expense${spent.length === 1 ? "" : "s"}`} href={`/expenses?range=custom&from=${r.from}&to=${r.to}`} />
        <Figure label={collected >= cost ? "Profit" : "Loss"} value={inr(Math.abs(collected - cost))} sub="Collected less spent" tone={collected >= cost ? "good" : "bad"} />
        <Figure label="New admissions" value={joined} />
        <Figure label="Plans renewed" value={rate === null ? "–" : `${rate}%`} sub={ended.length ? `${renewed.length} of ${ended.length} that ended` : "No plan ended"} />
        <Figure label="Not renewed" value={lost.length} sub="Listed below" tone={lost.length ? "bad" : "plain"} />
      </Figures>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel title="Last 6 months">
          <div className="px-4 pt-4 sm:px-5">
            <div className="flex gap-4 text-[13px] text-slate-700">
              <Key colour="#1E293B">Collected</Key>
              <Key colour="#94A3B8">Spent</Key>
            </div>
            <div className="mt-3 grid h-40 grid-cols-6 items-end gap-2 border-b border-slate-900/[0.13]" aria-hidden="true">
              {byMonth.map((m) => (
                <div key={m.name} className="flex h-full items-end justify-center gap-[2px] rounded-t-lg hover:bg-paper" title={`${m.name}: collected ${inr(m.got)}, spent ${inr(m.out)}`}>
                  <span className="w-1/3 max-w-6 rounded-t bg-[#1E293B]" style={{ height: `${(m.got / top) * 100}%` }} />
                  <span className="w-1/3 max-w-6 rounded-t bg-[#94A3B8]" style={{ height: `${(m.out / top) * 100}%` }} />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-6 gap-2 pb-3 pt-1.5 text-center text-[13px] text-slate-600" aria-hidden="true">
              {byMonth.map((m) => (
                <span key={m.name}>{m.name}</span>
              ))}
            </div>
          </div>
          <table className={TABLE}>
            <thead>
              <tr>
                <th className={TH}>Month</th>
                <th className={`${TH} text-right`}>Collected</th>
                <th className={`${TH} text-right`}>Spent</th>
                <th className={`${TH} text-right`}>Left</th>
              </tr>
            </thead>
            <tbody>
              {[...byMonth].reverse().map((m) => (
                <tr key={m.name}>
                  <td className={TD}>{m.name}</td>
                  <td className={`${TD} text-right`}>{inr(m.got)}</td>
                  <td className={`${TD} text-right`}>{inr(m.out)}</td>
                  <td className={`${TD} text-right font-semibold ${m.got < m.out ? "text-rose-700" : "text-navy"}`}>
                    {m.got < m.out ? "−" : ""}
                    {inr(Math.abs(m.got - m.out))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        <div className="grid content-start gap-4">
          <Panel title="Plans sold" count={sold.length}>
            {planRows.length === 0 ? (
              <Empty art="plans" title="No plan sold in this period" />
            ) : (
              <Bars rows={planRows.map(([label, x]) => ({ label, value: x.amount, text: inr(x.amount), sub: `${x.count} sold` }))} />
            )}
          </Panel>
          {modes.length > 0 && (
            <Panel title="How members paid">
              <Bars rows={modes.map((m) => ({ ...m, text: inr(m.value) }))} />
            </Panel>
          )}
          {costs.length > 0 && (
            <Panel title="Where money was spent">
              <Bars colour="#94A3B8" rows={costs.map(([label, value]) => ({ label, value, text: inr(value) }))} />
            </Panel>
          )}
        </div>
      </div>

      <Panel title="Ended and not renewed" count={lost.length} className="mt-4">
        {lost.length === 0 ? (
          <Empty art="done" title="Nobody lost in this period" />
        ) : (
          <ul>
            {lost.slice(0, LOST_ROWS).map((m) => {
              const s = bySummary.get(m.member_id);
              if (!s) return null;
              return (
                <li key={m.id} className="border-b border-line last:border-b-0">
                  <Link href={`/members/${m.member_id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 sm:px-5">
                    <Avatar member={s.member} size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-slate-900">{s.member.name}</span>
                      <span className="block text-[13px] text-slate-600">
                        {m.plan_name}
                        {s.status === "left" && ", left the gym"}
                      </span>
                    </span>
                    <span className="text-right text-[13px] text-slate-600">
                      ended {fmtDate(m.end_date)}
                      <span className="block">{diffDays(m.end_date, today) === 1 ? "yesterday" : `${diffDays(m.end_date, today)} days ago`}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {lost.length > LOST_ROWS && (
          <Link href="/members?status=expired" className="block border-t border-line px-5 py-3 text-center text-[13px] font-semibold text-accent-dim hover:bg-accent-tint">
            See all expired members
          </Link>
        )}
      </Panel>

      {gym.attendance_on && (
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <Panel title="Busiest hours">
            {hours.size === 0 ? (
              <Empty art="members" title="No visits marked in this period" />
            ) : (
              <>
                <p className="px-4 pt-3 text-[14px] text-slate-700 sm:px-5">
                  {visits.length} visits, about {Math.round(visits.length / dayCount)} a day.
                </p>
                <Bars rows={[...hours].sort((a, b) => a[0] - b[0]).map(([h, n]) => ({ label: `${hourLabel(h)} to ${hourLabel((h + 1) % 24)}`, value: n, text: String(n) }))} />
              </>
            )}
          </Panel>
          <Panel title="Came most">
            {perMember.length === 0 ? (
              <Empty art="members" title="No visits marked in this period" />
            ) : (
              <Bars
                rows={perMember
                  .filter(([id]) => bySummary.has(id))
                  .slice(0, 8)
                  .map(([id, n]) => ({ label: bySummary.get(id)!.member.name, value: n, text: `${n} day${n === 1 ? "" : "s"}` }))}
              />
            )}
          </Panel>
        </div>
      )}

      <Panel title="Download for Excel" className="mt-4">
        <div className="flex flex-wrap gap-2 p-4 sm:p-5">
          {files.map((f) => (
            <a key={f.kind} href={`/api/export/${f.kind}?from=${r.from}&to=${r.to}`} className={SECONDARY}>
              <Download size={15} /> {f.label}
            </a>
          ))}
        </div>
      </Panel>
      <p className="mt-3 text-[13px] text-slate-600">A plan counts as ended from the day after its last day{r.to >= today ? `, so this covers plans that ended up to ${fmtDate(addDays(today, -1))}` : ""}.</p>
    </>
  );
}

/** Adds up numbers under the same name, biggest first. */
function group(list: [string, number][]): [string, number][] {
  const out = new Map<string, number>();
  for (const [k, n] of list) out.set(k, (out.get(k) ?? 0) + n);
  return [...out].sort((a, b) => b[1] - a[1]);
}

function Key({ colour, children }: { colour: string; children: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="size-3 rounded-sm" style={{ background: colour }} /> {children}
    </span>
  );
}

function Bars({ rows, colour = "#1E293B" }: { rows: { label: string; value: number; text: string; sub?: string }[]; colour?: string }) {
  const top = Math.max(1, ...rows.map((x) => x.value));
  return (
    <ul className="grid gap-3 px-4 py-4 sm:px-5">
      {rows.map((x) => (
        <li key={x.label}>
          <div className="flex items-baseline justify-between gap-3 text-[14px]">
            <span className="min-w-0 truncate font-medium text-navy">
              {x.label}
              {x.sub && <span className="ml-2 font-normal text-slate-600">{x.sub}</span>}
            </span>
            <span className="font-semibold text-navy">{x.text}</span>
          </div>
          <div className="mt-1 h-2 rounded bg-paper">
            <div className="h-2 rounded" style={{ width: `${(x.value / top) * 100}%`, background: colour }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
