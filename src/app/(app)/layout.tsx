import { OwnerProvider } from "@/components/owner-only";
import Shell from "@/components/shell";
import { isOwner } from "@/lib/auth";
import { getGym, reminderQueue } from "@/lib/data";
import { diffDays, fmtDate, todayIST } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const today = todayIST();
  const { gym, summaries, session } = await getGym(today);
  const queue = reminderQueue(summaries, gym, today);
  // The gym's software subscription: a gentle note in the last week and after it ends (nothing is blocked).
  const left = gym.paid_till ? diffDays(today, gym.paid_till) : null;
  const notice =
    left === null || left > 7
      ? null
      : left >= 0
        ? `Your Gym Manager subscription ends on ${fmtDate(gym.paid_till)}. Contact your Gym Manager admin to renew it.`
        : `Your Gym Manager subscription ended on ${fmtDate(gym.paid_till)}. Contact your Gym Manager admin to renew it.`;
  return (
    <Shell gymName={gym.name} reminders={queue.renewals.length} attendance={Boolean(gym.attendance_on)} adminView={session.kind === "super"} notice={notice}>
      <OwnerProvider owner={isOwner(session)}>{children}</OwnerProvider>
    </Shell>
  );
}
