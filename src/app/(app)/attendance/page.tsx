import Link from "next/link";
import { Empty, PageHead } from "@/components/ui";
import { AWAY_DAYS, VISIT_WINDOW, expectedToday, getGym, messageLink, notComing } from "@/lib/data";
import { fmtDay, istDate, isIsoDate, todayIST } from "@/lib/dates";
import { CARD, PRIMARY } from "@/lib/look";
import AttendanceView, { type VisitRow } from "./attendance-view";

export const metadata = { title: "Attendance" };

const TIME = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export default async function AttendancePage({ searchParams }: { searchParams: Promise<{ day?: string; show?: string }> }) {
  const sp = await searchParams;
  const today = todayIST();
  const { summaries, visits, gym } = await getGym(today);
  if (!gym.attendance_on) {
    return (
      <>
        <PageHead title="Attendance" art="attendance" />
        <section className={CARD}>
          <Empty
            art="done"
            title="Attendance is off"
            sub="It is up to you. Turn it on in Settings if you want to mark who comes and see who has stopped coming."
            action={
              <Link href="/settings" className={PRIMARY}>
                Open Settings
              </Link>
            }
          />
        </section>
      </>
    );
  }
  const day = isIsoDate(sp.day) && sp.day < today ? sp.day : today;
  const marked = new Map(visits.filter((v) => v.day === day).map((v) => [v.member_id, v]));
  const expected = new Set(expectedToday(summaries, day).map((s) => s.member.id));
  const away = new Set(notComing(summaries).map((s) => s.member.id));

  const rows: VisitRow[] = summaries
    .filter((s) => s.status !== "left" || marked.has(s.member.id))
    .map((s) => {
      const v = marked.get(s.member.id);
      return {
        member: { id: s.member.id, name: s.member.name, phone: s.member.phone, photo_path: s.member.photo_path },
        status: s.status,
        daysLeft: s.daysLeft,
        due: s.due,
        pausedTill: s.pause?.to_date ?? null,
        came: Boolean(v),
        // The time is only known when the mark was made on the day itself.
        time: v && istDate(v.created_at) === day ? TIME.format(new Date(v.created_at)) : null,
        expected: expected.has(s.member.id),
        away: away.has(s.member.id),
        daysAway: s.daysAway,
        lastVisit: s.lastVisit,
        awayHref: away.has(s.member.id) ? messageLink("absent", s, gym) : null,
        messagedOn: s.lastAbsentReminder ? istDate(s.lastAbsentReminder.sent_at) : null,
      };
    })
    .sort((a, b) => a.member.name.localeCompare(b.member.name));

  return (
    <>
      <PageHead title="Attendance" art="attendance" sub={fmtDay(day)} />
      <AttendanceView key={day} rows={rows} day={day} today={today} initialShow={sp.show ?? ""} awayDays={AWAY_DAYS} started={visits.length > 0} windowDays={VISIT_WINDOW} sendFrom={gym.whatsapp_phone} />
    </>
  );
}
