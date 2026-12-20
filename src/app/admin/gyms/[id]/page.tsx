import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarClock, IndianRupee, Store, UserCheck, Users } from "lucide-react";
import { PageHead, Pill, Tile } from "@/components/ui";
import { openGymAction } from "@/lib/admin-actions";
import { requireSuper } from "@/lib/auth";
import { fmtDate, fmtDateTime, fmtShort, istDate, todayIST } from "@/lib/dates";
import { PRIMARY } from "@/lib/look";
import { inr } from "@/lib/money";
import { getGymRow, gymStats, listUsers } from "@/lib/store";
import { subscription } from "@/lib/subscription";
import GymAdmin from "./gym-admin";

export const metadata = { title: "Gym" };

export default async function AdminGymPage({ params }: { params: Promise<{ id: string }> }) {
  // Checked here as well as in the layout: Next can render a page without its layout, so the layout alone is not a lock.
  await requireSuper();
  const { id } = await params;
  const today = todayIST();
  const [gym, users, stats] = await Promise.all([getGymRow(id), listUsers(id), gymStats(today)]);
  if (!gym) notFound();
  const st = stats.get(id);
  const sub = subscription(gym.paid_till, today);
  const now = Date.now();

  return (
    <>
      <Link href="/admin" className="mb-3 inline-flex h-9 items-center gap-1.5 text-[13px] font-semibold text-slate-500 hover:text-navy">
        <ArrowLeft size={15} /> All gyms
      </Link>
      <PageHead
        title={gym.name}
        sub={
          <span className="flex flex-wrap items-center gap-2">
            {gym.status === "suspended" ? <Pill tone="bad">Paused</Pill> : <Pill tone="good">Active</Pill>}
            {sub.due && <Pill tone={sub.tone}>{sub.label}</Pill>}
            {gym.city && <span>{gym.city}</span>}
          </span>
        }
        actions={
          <form action={openGymAction.bind(null, gym.id)} className="w-[calc(100vw-2rem)] sm:w-auto">
            <button className={`${PRIMARY} h-11 w-full sm:w-auto`}>
              <Store size={16} /> Open gym
            </button>
          </form>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Active members" value={st?.active_members ?? 0} icon={UserCheck} tone="good" />
        <Tile label="Members" value={st?.members ?? 0} sub="Not counting left" icon={Users} />
        <Tile label="This month" value={inr(st?.month_collection ?? 0)} sub="Fees collected" icon={IndianRupee} tone="brand" />
        <Tile label="Last payment" value={st?.last_payment_at ? fmtShort(istDate(st.last_payment_at)) : "—"} sub="Entered by the gym" icon={CalendarClock} />
      </div>

      <GymAdmin
        today={today}
        gym={{
          id: gym.id,
          name: gym.name,
          city: gym.city,
          address: gym.address,
          phone: gym.phone,
          whatsapp_phone: gym.whatsapp_phone,
          paid_till: gym.paid_till ?? "",
          admin_notes: gym.admin_notes,
          status: gym.status,
          created: fmtDate(gym.created_at.slice(0, 10)),
        }}
        logins={users.map((u) => ({
          id: u.id,
          name: u.name,
          phone: u.phone,
          active: u.active,
          locked: Boolean(u.locked_until && Date.parse(u.locked_until) > now),
          lastLogin: u.last_login_at ? fmtDateTime(u.last_login_at) : null,
        }))}
      />
    </>
  );
}
