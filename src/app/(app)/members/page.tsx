import { AWAY_DAYS, getGym, messageLink, renewalKind } from "@/lib/data";
import { todayIST } from "@/lib/dates";
import { PageHead } from "@/components/ui";
import { duesLite, latestLite } from "@/components/member-rows";
import MembersView, { type Row } from "./members-view";

export const metadata = { title: "Members" };

export default async function MembersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { q = "", status = "all" } = await searchParams;
  const today = todayIST();
  const { summaries, gym, plans } = await getGym(today);
  const rows: Row[] = summaries.map((s) => {
    const kind = renewalKind(s);
    return {
      member: { id: s.member.id, name: s.member.name, phone: s.member.phone, photo_path: s.member.photo_path, joined_on: s.member.joined_on },
      status: s.status,
      daysLeft: s.daysLeft,
      due: s.due,
      plan: s.latest ? { name: s.latest.plan_name, end_date: s.latest.end_date, list: s.latest.list_price, final: s.latest.final_price } : null,
      latest: latestLite(s),
      dues: duesLite(s),
      renewal: kind ? { kind, href: messageLink(kind, s, gym), membershipId: s.latest?.id ?? null } : null,
      duesHref: s.due > 0 ? messageLink("dues", s, gym) : null,
      pausedTill: s.pause?.to_date ?? null,
      away: s.daysAway !== null && s.daysAway >= AWAY_DAYS ? s.daysAway : null,
    };
  });
  return (
    <>
      <PageHead title="Members" art="members" sub={`${summaries.filter((s) => s.status !== "left").length} members, ${summaries.filter((s) => s.status === "left").length} left`} />
      <MembersView rows={rows} plans={plans} today={today} initialQuery={q} initialStatus={status} />
    </>
  );
}
