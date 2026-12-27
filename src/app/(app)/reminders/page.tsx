import Link from "next/link";
import { Info } from "@/components/icons";
import { DuesRow, RenewalRow } from "@/components/member-rows";
import { WhatsAppButton } from "@/components/actions-ui";
import { Avatar, Empty, PageHead, Panel, SendFrom } from "@/components/ui";
import { EXPIRED_FOLLOW_UP_DAYS, birthdays, getGym, messageLink, reminderQueue } from "@/lib/data";
import { fmtDateTime, istDate, todayIST } from "@/lib/dates";

export const metadata = { title: "Reminders" };

const KIND: Record<string, string> = { expiring: "Renewal reminder", expired: "Plan ended", dues: "Fees due", receipt: "Receipt", absent: "Not coming", birthday: "Birthday wish" };

export default async function RemindersPage() {
  const today = todayIST();
  const { summaries, gym, plans, reminders, members } = await getGym(today);
  const queue = reminderQueue(summaries, gym, today);
  const sentToday = reminders.filter((r) => istDate(r.sent_at) === today).sort((a, b) => b.sent_at.localeCompare(a.sent_at));
  const cakes = birthdays(summaries, today);
  const wished = new Set(sentToday.filter((r) => r.kind === "birthday").map((r) => r.member_id));
  const names = new Map(members.map((m) => [m.id, m.name]));

  return (
    <>
      <PageHead
        title="Reminders" art="reminders"
        sub={
          "Press Remind, then Send in WhatsApp. Each member drops off this list once reminded."
        }
      />

      <SendFrom phone={gym.whatsapp_phone} className="mb-3" />
      <div className="mb-4 flex items-start gap-2.5 rounded-2xl bg-accent-tint px-4 py-3 text-[14px] text-accent-dim ">
        <Info size={17} className="mt-0.5 shrink-0" />
        <span>
          Renewal reminders appear here <b>{gym.reminder_days} day{gym.reminder_days === 1 ? "" : "s"}</b> before a plan ends, and again once it has ended (for {EXPIRED_FOLLOW_UP_DAYS} days). Fees-due reminders appear once a week.{" "}
          <Link href="/settings" className="font-semibold underline">
            Change timing or wording
          </Link>
        </span>
      </div>

      {cakes.length > 0 && (
        <Panel title="Birthdays today" count={cakes.length} className="mb-4">
          <ul>
            {cakes.map((s) => (
              <li key={s.member.id} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0 sm:px-5">
                <Avatar member={s.member} />
                <Link href={`/members/${s.member.id}`} className="min-w-0 flex-1 truncate font-semibold text-slate-900 hover:underline">
                  {s.member.name}
                </Link>
                {wished.has(s.member.id) && <span className="text-[14px] text-slate-600">Wished</span>}
                <WhatsAppButton href={messageLink("birthday", s, gym)} memberId={s.member.id} membershipId={null} kind="birthday" label="Wish" sentLabel="Sent" />
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Renewal reminders to send" count={queue.renewals.length}>
          {queue.renewals.length === 0 ? (
            <Empty art="done" title="All done for today" sub="No plan is ending soon without a reminder." />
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
            <Empty art="done" title="Nothing to chase" sub="No pending fees without a reminder this week." />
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
          <Empty art="messages" title="No messages sent today" />
        ) : (
          <ul>
            {sentToday.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5 sm:px-5 text-[14px] last:border-b-0">
                <Link href={`/members/${r.member_id}`} className="text-[16px] font-semibold text-slate-900 hover:underline">
                  {names.get(r.member_id) ?? "Deleted member"}
                </Link>
                <span className="text-[14px] text-slate-500">
                  {KIND[r.kind]}, {fmtDateTime(r.sent_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
