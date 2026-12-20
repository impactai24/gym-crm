import Link from "next/link";
import { BellRing, CheckCircle2, Info, Wallet } from "lucide-react";
import { DuesRow, RenewalRow } from "@/components/member-rows";
import { Empty, PageHead, Panel, SendFrom } from "@/components/ui";
import { EXPIRED_FOLLOW_UP_DAYS, getGym, reminderQueue } from "@/lib/data";
import { fmtDateTime, istDate, todayIST } from "@/lib/dates";

export const metadata = { title: "Reminders" };

const KIND: Record<string, string> = { expiring: "Renewal reminder", expired: "Plan ended", dues: "Fees due", receipt: "Receipt" };

export default async function RemindersPage() {
  const today = todayIST();
  const { summaries, gym, plans, reminders, members } = await getGym(today);
  const queue = reminderQueue(summaries, gym, today);
  const sentToday = reminders.filter((r) => istDate(r.sent_at) === today).sort((a, b) => b.sent_at.localeCompare(a.sent_at));
  const names = new Map(members.map((m) => [m.id, m.name]));

  return (
    <>
      <PageHead
        title="Reminders"
        sub={
          <>
            Press Remind, then Send in WhatsApp. Each member drops off this list once reminded.
            <SendFrom phone={gym.whatsapp_phone} className="mt-1" />
          </>
        }
      />

      <div className="mb-4 flex items-start gap-2.5 rounded-2xl bg-sky-50 px-4 py-3 text-[13px] text-accent-dim ring-1 ring-sky-200">
        <Info size={17} className="mt-0.5 shrink-0" />
        <span>
          Renewal reminders appear here <b>{gym.reminder_days} day{gym.reminder_days === 1 ? "" : "s"}</b> before a plan ends, and again once it has ended (for {EXPIRED_FOLLOW_UP_DAYS} days). Fees-due reminders appear once a week.{" "}
          <Link href="/settings" className="font-semibold underline">
            Change timing or wording
          </Link>
        </span>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Renewal reminders to send" count={queue.renewals.length}>
          {queue.renewals.length === 0 ? (
            <Empty icon={CheckCircle2} title="All done for today" sub="No plan is ending soon without a reminder." />
          ) : (
            <ul>
              {queue.renewals.map((s) => (
                <RenewalRow key={s.member.id} s={s} gym={gym} plans={plans} today={today} />
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Fees-due reminders" count={queue.dues.length}>
          {queue.dues.length === 0 ? (
            <Empty icon={Wallet} title="Nothing to chase" sub="No pending fees without a reminder this week." />
          ) : (
            <ul>
              {queue.dues.map((s) => (
                <DuesRow key={s.member.id} s={s} gym={gym} today={today} />
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Sent today" count={sentToday.length} className="mt-4">
        {sentToday.length === 0 ? (
          <Empty icon={BellRing} title="No messages sent today" />
        ) : (
          <ul>
            {sentToday.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 border-b border-navy/[0.05] px-5 py-2.5 text-[13px] last:border-b-0">
                <Link href={`/members/${r.member_id}`} className="font-semibold text-slate-900 hover:underline">
                  {names.get(r.member_id) ?? "Deleted member"}
                </Link>
                <span className="text-xs text-slate-500">
                  {KIND[r.kind]} · {fmtDateTime(r.sent_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
