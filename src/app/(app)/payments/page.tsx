import Link from "next/link";
import { Download } from "@/components/icons";
import { Avatar, Empty, PageHead, Panel, TABLE, TD, TH, TR, Figure, Figures } from "@/components/ui";
import { RangeTabs } from "@/components/range-tabs";
import { getGym } from "@/lib/data";
import { fmtDate, fmtDateTime, istDate, todayIST } from "@/lib/dates";
import { SECONDARY } from "@/lib/look";
import { inr } from "@/lib/money";
import { fmtPhone } from "@/lib/phone";
import { rangeLabel, resolveRange } from "@/lib/ranges";
import { isOwner } from "@/lib/auth";
import { gymStore } from "@/lib/store";
import { payModeLabel, type DeletedPayment } from "@/lib/types";

export const metadata = { title: "Payments" };

/** Rows drawn on the page. The Excel download always has them all. */
const MAX_ROWS = 200;

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ range?: string; from?: string; to?: string }> }) {
  const sp = await searchParams;
  const today = todayIST();
  const { payments, members, memberships, gym, session } = await getGym(today);
  const r = resolveRange(sp, today);

  // Owners see what was deleted and by whom, by the date the payment had.
  const deleted = isOwner(session)
    ? (await gymStore(gym.id).between<DeletedPayment>("gym_deleted_payments", "paid_on", r.from, r.to)).sort((a, b) => b.created_at.localeCompare(a.created_at))
    : [];

  const inRange = (d: string) => d >= r.from && d <= r.to;
  const list = payments.filter((p) => inRange(p.paid_on)).sort((a, b) => b.paid_on.localeCompare(a.paid_on) || b.receipt_no - a.receipt_no);
  const total = list.reduce((n, p) => n + p.amount, 0);
  // The totals count every payment; the list below draws the newest ones so a long period stays quick on a phone.
  const shown = list.slice(0, MAX_ROWS);
  const byMode = (modes: string[]) => list.filter((p) => modes.includes(p.mode)).reduce((n, p) => n + p.amount, 0);
  // Renewals and discounts are counted by the day they were entered, admissions by the joining date (as on Home).
  const made = memberships.filter((m) => inRange(istDate(m.created_at)));
  const discount = made.reduce((n, m) => n + Math.max(0, m.list_price - m.final_price), 0);
  const memberById = new Map(members.map((m) => [m.id, m]));
  const planById = new Map(memberships.map((m) => [m.id, m]));

  return (
    <>
      <PageHead
        title="Payments" art="money"
        sub={rangeLabel(r)}
        actions={
          <a href={`/api/export/payments?from=${r.from}&to=${r.to}`} className={SECONDARY}>
            <Download size={15} /> Excel
          </a>
        }
      />

      <RangeTabs path="/payments" r={r} today={today} />

      <Figures cols="grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
        <Figure label="Collected" value={inr(total)} sub={`${list.length} payment${list.length === 1 ? "" : "s"}`} />
        <Figure label="Cash" value={inr(byMode(["cash"]))} />
        <Figure label="UPI" value={inr(byMode(["upi"]))} />
        <Figure label="Card / bank" value={inr(byMode(["card", "bank"]))} />
        <Figure label="New admissions" value={members.filter((m) => inRange(m.joined_on)).length} sub={(() => {
            const n = made.filter((m) => m.kind === "renewal").length;
            return `${n} renewal${n === 1 ? "" : "s"}`;
          })()} />
        <Figure label="Discount given" value={inr(discount)} sub="On plans sold" />
      </Figures>

      <Panel title="Payments" count={list.length} className="mt-4">
        {list.length === 0 ? (
          <Empty art="money" title="No payments in this period" />
        ) : (
          <>
          {/* Phone: one card per payment instead of a wide table. */}
          <ul className="md:hidden">
            {shown.map((p) => {
              const m = memberById.get(p.member_id);
              const ms = p.membership_id ? planById.get(p.membership_id) : undefined;
              return (
                <li key={p.id} className="border-b border-line last:border-b-0">
                  <Link href={`/receipt/${p.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-accent-tint">
                    {m && <Avatar member={m} size={36} />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold text-slate-900">{m?.name ?? "Deleted member"}</span>
                      <span className="block truncate text-[14px] text-slate-500">
                        {fmtDate(p.paid_on)}, {payModeLabel(p.mode)}
                        {ms ? `, ${ms.plan_name}` : ""}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-semibold text-good">{inr(p.amount)}</span>
                      <span className="block text-[13px] text-accent-dim">#{p.receipt_no}</span>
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
                              <span className="block text-[14px] text-slate-500">{fmtPhone(m.phone)}</span>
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
            <p className="border-t border-line px-4 py-3 text-center text-[14px] text-slate-500">
              Showing the newest {shown.length} of {list.length}. The totals above count all of them; press Excel for the full list.
            </p>
          )}
          </>
        )}
      </Panel>

      {deleted.length > 0 && (
        <Panel title="Deleted payments" count={deleted.length} className="mt-4">
          <ul>
            {deleted.slice(0, MAX_ROWS).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 last:border-b-0 sm:px-5">
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-slate-900">{p.member_name}</span>
                  <span className="block text-[14px] text-slate-600">
                    Deleted by {p.deleted_by}, {fmtDateTime(p.created_at)}
                    {p.deleted_with !== "payment" && ` (with the ${p.deleted_with})`}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-semibold text-slate-600 line-through">{inr(p.amount)}</span>
                  <span className="block text-[14px] text-slate-600">
                    #{p.receipt_no}, {payModeLabel(p.mode)}, {fmtDate(p.paid_on)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}
