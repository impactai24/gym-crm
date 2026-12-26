import { notFound } from "next/navigation";
import { Store } from "@/components/icons";
import { PageHead, Status, Figure, Figures } from "@/components/ui";
import { openGymAction } from "@/lib/admin-actions";
import { requireSuper } from "@/lib/auth";
import { fmtDate, fmtDateTime, fmtShort, istDate, todayIST } from "@/lib/dates";
import { CTA } from "@/lib/look";
import { hasLockedTries } from "@/lib/login-limit";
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
  const locked = await Promise.all(users.map((u) => hasLockedTries(u.id)));

  return (
    <>
      <PageHead
        back={{ href: "/admin", label: "All gyms" }}
        title={gym.name}
        sub={
          <span className="flex flex-wrap items-center gap-2">
            {gym.status === "suspended" ? <Chip><Status tone="bad">Paused</Status></Chip> : <Chip><Status tone="good">Active</Status></Chip>}
            {sub.due && <Chip><Status tone={sub.tone}>{sub.label}</Status></Chip>}
            {gym.city && <span>{gym.city}</span>}
          </span>
        }
        actions={
          <form action={openGymAction.bind(null, gym.id)} className="w-[calc(100vw-2rem)] sm:w-auto">
            <button className={`${CTA} h-11 w-full sm:w-auto`}>
              <Store size={16} /> Open gym
            </button>
          </form>
        }
      />

      <Figures cols="grid-cols-2 lg:grid-cols-4">
        <Figure label="Active members" value={st?.active_members ?? 0} sub="On a running plan" />
        <Figure label="Members" value={st?.members ?? 0} sub="Not counting left" />
        <Figure label="This month" value={inr(st?.month_collection ?? 0)} sub="Fees collected" />
        <Figure label="Last payment" value={st?.last_payment_at ? fmtShort(istDate(st.last_payment_at)) : "—"} sub="Entered by the gym" />
      </Figures>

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
        logins={users.map((u, i) => ({
          id: u.id,
          name: u.name,
          phone: u.phone,
          role: u.role,
          active: u.active,
          locked: locked[i]!,
          lastLogin: u.last_login_at ? fmtDateTime(u.last_login_at) : null,
        }))}
      />
    </>
  );
}

/** A white backing, so a status stays readable on the phone's blue header. */
function Chip({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex rounded-full bg-white px-2.5 py-0.5">{children}</span>;
}
