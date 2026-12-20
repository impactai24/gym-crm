import Link from "next/link";
import { BadgePercent, Banknote, Download, IndianRupee, QrCode, RefreshCw, UserPlus } from "lucide-react";
import { Avatar, Empty, PageHead, Panel, TABLE, TD, TH, TR, Tile } from "@/components/ui";
import { getGym } from "@/lib/data";
import { fmtDate, isIsoDate, istDate, monthStart, prevMonthRange, todayIST } from "@/lib/dates";
import { FIELD, SECONDARY, SMALL_PRIMARY } from "@/lib/look";
import { inr } from "@/lib/money";
import { fmtPhone } from "@/lib/phone";
import { payModeLabel } from "@/lib/types";

export const metadata = { title: "Payments" };

const RANGES = [
  { key: "today", label: "Today" },
  { key: "month", label: "This month" },
  { key: "last-month", label: "Last month" },
  { key: "all", label: "All time" },
];

/** Rows drawn on the page. The Excel download always has them all. */
const MAX_ROWS = 200;

function resolve(range: string, from: string | undefined, to: string | undefined, today: string) {
  if (isIsoDate(from) && isIsoDate(to) && from <= to) return { key: "custom", from, to };
  if (range === "today") return { key: range, from: today, to: today };
  if (range === "last-month") return { key: range, ...prevMonthRange(today) };
  if (range === "all") return { key: range, from: "2000-01-01", to: "2999-12-31" };
  return { key: "month", from: monthStart(today), to: today };
}

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ range?: string; from?: string; to?: string }> }) {
  const sp = await searchParams;
  const today = todayIST();
  const { payments, members, memberships } = await getGym(today);
  const r = resolve(sp.range ?? "month", sp.from, sp.to, today);

  const inRange = (d: string) => d >= r.from && d <= r.to;
  const list = payments.filter((p) => inRange(p.paid_on)).sort((a, b) => b.paid_on.localeCompare(a.paid_on) || b.receipt_no - a.receipt_no);
  const total = list.reduce((n, p) => n + p.amount, 0);
  // The totals count every payment; the list below draws the newest ones so a long period stays quick on a phone.
  const shown = list.slice(0, MAX_ROWS);
  const byMode = (modes: string[]) => list.filter((p) => modes.includes(p.mode)).reduce((n, p) => n + p.amount, 0);
  // Admissions and renewals are counted by the day they were entered.
  const made = memberships.filter((m) => inRange(istDate(m.created_at)));
  const discount = made.reduce((n, m) => n + Math.max(0, m.list_price - m.final_price), 0);
  const memberById = new Map(members.map((m) => [m.id, m]));
  const planById = new Map(memberships.map((m) => [m.id, m]));
  const label = r.key === "custom" ? `${fmtDate(r.from)} – ${fmtDate(r.to)}` : r.key === "all" ? "All time" : r.from === r.to ? fmtDate(r.from) : `${fmtDate(r.from)} – ${fmtDate(r.to)}`;

  return (
    <>
      <PageHead
        title="Payments"
        sub={label}
        actions={
          <a href={`/api/export/payments?from=${r.from}&to=${r.to}`} className={SECONDARY}>
            <Download size={15} /> Excel
          </a>
        }
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {[...RANGES, { key: "custom", label: "Pick dates" }].map((x) => (
            <Link
              key={x.key}
              href={x.key === "custom" ? `/payments?range=custom&from=${r.key === "all" ? monthStart(today) : r.from}&to=${r.key === "all" ? today : r.to}` : `/payments?range=${x.key}`}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold ring-1 transition ${r.key === x.key ? "bg-accent text-white ring-accent" : "bg-white text-navy/70 ring-navy/10 hover:ring-navy/25"}`}
            >
              {x.label}
            </Link>
          ))}
        </div>
        {/* Phone: the date boxes only show after "Pick dates", so the totals stay near the top. */}
        <form action="/payments" className={`${r.key === "custom" ? "grid" : "hidden"} grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 lg:flex lg:flex-wrap`}>
          <input type="hidden" name="range" value="custom" />
          <input type="date" name="from" defaultValue={r.key === "custom" ? r.from : ""} required className={`${FIELD} h-10 min-h-10 min-w-0 px-2 py-1 lg:w-auto lg:px-3.5`} aria-label="From" />
          <span className="text-center text-slate-400">to</span>
          <input type="date" name="to" defaultValue={r.key === "custom" ? r.to : ""} required className={`${FIELD} h-10 min-h-10 min-w-0 px-2 py-1 lg:w-auto lg:px-3.5`} aria-label="To" />
          <button className={`${SMALL_PRIMARY} col-span-3 h-10 lg:col-span-1`}>Show</button>
        </form>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <Tile label="Collected" value={inr(total)} sub={`${list.length} payment${list.length === 1 ? "" : "s"}`} icon={IndianRupee} tone="brand" />
        <Tile label="Cash" value={inr(byMode(["cash"]))} icon={Banknote} />
        <Tile label="UPI" value={inr(byMode(["upi"]))} icon={QrCode} />
        <Tile label="Card / bank" value={inr(byMode(["card", "bank"]))} icon={IndianRupee} />
        <Tile label="New admissions" value={made.filter((m) => m.kind === "new").length} sub={(() => {
            const n = made.filter((m) => m.kind === "renewal").length;
            return `${n} renewal${n === 1 ? "" : "s"}`;
          })()} icon={UserPlus} tone="good" />
        <Tile label="Discount given" value={inr(discount)} sub="On plans sold" icon={BadgePercent} tone={discount ? "orange" : "plain"} />
      </div>

      <Panel title="Payments" count={list.length} className="mt-4">
        {list.length === 0 ? (
          <Empty icon={RefreshCw} title="No payments in this period" />
        ) : (
          <>
          {/* Phone: one card per payment instead of a wide table. */}
          <ul className="md:hidden">
            {shown.map((p) => {
              const m = memberById.get(p.member_id);
              const ms = p.membership_id ? planById.get(p.membership_id) : undefined;
              return (
                <li key={p.id} className="border-b border-navy/[0.05] last:border-b-0">
                  <Link href={`/receipt/${p.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-sky-50">
                    {m && <Avatar member={m} size={36} />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-semibold text-slate-900">{m?.name ?? "Deleted member"}</span>
                      <span className="block truncate text-xs text-slate-500">
                        {fmtDate(p.paid_on)} · {payModeLabel(p.mode)}
                        {ms ? ` · ${ms.plan_name}` : ""}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-semibold text-good">{inr(p.amount)}</span>
                      <span className="block text-[11px] text-accent-dim">#{p.receipt_no}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className={TABLE}>
              <thead>
                <tr>
                  <th className={TH}>Receipt</th>
                  <th className={TH}>Date</th>
                  <th className={TH}>Member</th>
                  <th className={TH}>Plan</th>
                  <th className={TH}>Mode</th>
                  <th className={`${TH} text-right`}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => {
                  const m = memberById.get(p.member_id);
                  const ms = p.membership_id ? planById.get(p.membership_id) : undefined;
                  return (
                    <tr key={p.id} className={TR}>
                      <td className={TD}>
                        <Link href={`/receipt/${p.id}`} className="font-semibold text-accent-dim hover:underline">
                          #{p.receipt_no}
                        </Link>
                      </td>
                      <td className={`${TD} whitespace-nowrap`}>{fmtDate(p.paid_on)}</td>
                      <td className={TD}>
                        {m ? (
                          <Link href={`/members/${m.id}`} className="flex items-center gap-2.5 hover:underline">
                            <Avatar member={m} size={28} />
                            <span>
                              <span className="block font-semibold text-slate-900">{m.name}</span>
                              <span className="block text-xs text-slate-500">{fmtPhone(m.phone)}</span>
                            </span>
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className={TD}>{ms?.plan_name ?? "—"}</td>
                      <td className={TD}>{payModeLabel(p.mode)}</td>
                      <td className={`${TD} text-right font-semibold text-good`}>{inr(p.amount)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {list.length > shown.length && (
            <p className="border-t border-navy/[0.05] px-4 py-3 text-center text-xs text-slate-500">
              Showing the newest {shown.length} of {list.length}. The totals above count all of them; press Excel for the full list.
            </p>
          )}
          </>
        )}
      </Panel>
    </>
  );
}
