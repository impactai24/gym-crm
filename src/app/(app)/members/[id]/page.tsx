import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "@/components/icons";
import { getGym, messageLink, renewalKind } from "@/lib/data";
import { todayIST } from "@/lib/dates";
import { PRIMARY, SECONDARY } from "@/lib/look";
import { duesLite, latestLite } from "@/components/member-rows";
import MemberView from "./member-view";

export const metadata = { title: "Member" };

export default async function MemberPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ joined?: string; payment?: string; photoError?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const today = todayIST();
  const { summaries, gym, plans, payments, reminders, changes, visits } = await getGym(today);
  const s = summaries.find((x) => x.member.id === id);
  if (!s) notFound();

  const kind = renewalKind(s);
  const myPayments = payments.filter((p) => p.member_id === id).sort((a, b) => b.paid_on.localeCompare(a.paid_on) || b.receipt_no - a.receipt_no);
  const myReminders = reminders.filter((r) => r.member_id === id).sort((a, b) => b.sent_at.localeCompare(a.sent_at));

  return (
    <>
      <div className="-mx-4 -mt-5 mb-4 gym-lines gym-lines-below bg-accent px-4 pb-2 sm:mx-0 sm:mt-0 sm:bg-transparent sm:bg-none sm:p-0">
        <Link href="/members" className="inline-flex h-9 items-center gap-1.5 text-[14px] font-semibold text-white/90 hover:underline sm:text-slate-600">
          <ArrowLeft size={16} /> All members
        </Link>
      </div>
      {sp.joined && (
        <div className="mb-4 flex flex-col gap-3 rounded-2xl bg-good-bg px-5 py-4 text-good sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-2.5 font-semibold">
            <CheckCircle2 size={20} /> Admission saved. {sp.photoError ? `(Photo not saved: ${sp.photoError})` : ""}
          </span>
          <span className="flex flex-wrap gap-2">
            {sp.payment && (
              <Link href={`/receipt/${sp.payment}`} className={PRIMARY}>
                Receipt &amp; send on WhatsApp
              </Link>
            )}
            <Link href="/members/new" className={SECONDARY}>
              Add another
            </Link>
          </span>
        </div>
      )}
      <MemberView
        s={s}
        plans={plans}
        today={today}
        payments={myPayments}
        reminders={myReminders}
        latest={latestLite(s)}
        dues={duesLite(s)}
        renewal={kind && (s.status === "expiring" || s.status === "expired") ? { kind, href: messageLink(kind, s, gym) } : null}
        duesHref={s.due > 0 && s.status !== "left" ? messageLink("dues", s, gym) : null}
        sendFrom={gym.whatsapp_phone}
        changes={changes.filter((c) => c.member_id === id).sort((a, b) => a.created_at.localeCompare(b.created_at))}
        visitDays={gym.attendance_on ? visits.filter((v) => v.member_id === id).map((v) => v.day) : null}
      />
    </>
  );
}
