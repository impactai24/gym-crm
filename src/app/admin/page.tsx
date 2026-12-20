import Link from "next/link";
import { AlarmClock, Building2, IndianRupee, Search, Users } from "lucide-react";
import { Empty, PageHead, Pill, Tile } from "@/components/ui";
import { requireSuper } from "@/lib/auth";
import { fmtShort, todayIST } from "@/lib/dates";
import { CARD, FIELD, ORANGE } from "@/lib/look";
import { inr } from "@/lib/money";
import { fmtPhone } from "@/lib/phone";
import { allUsers, gymStats, listGyms } from "@/lib/store";
import { subscription } from "@/lib/subscription";

export const metadata = { title: "Gyms" };

const FILTERS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "due", label: "Renewal due" },
  { key: "suspended", label: "Paused" },
] as const;

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ q?: string; f?: string }> }) {
  // Checked here as well as in the layout: Next can render a page without its layout, so the layout alone is not a lock.
  await requireSuper();
  const { q = "", f = "all" } = await searchParams;
  const today = todayIST();
  const [gyms, stats, users] = await Promise.all([listGyms(), gymStats(today), allUsers()]);
  const owner = new Map<string, { name: string; phone: string }>();
  for (const u of users) if (!owner.has(u.gym_id)) owner.set(u.gym_id, u);

  const rows = gyms
    .map((g) => ({ g, st: stats.get(g.id), sub: subscription(g.paid_till, today), owner: owner.get(g.id) }))
    .sort((a, b) => a.g.name.localeCompare(b.g.name));
  const count = {
    all: rows.length,
    active: rows.filter((r) => r.g.status === "active").length,
    due: rows.filter((r) => r.sub.due && r.g.status === "active").length,
    suspended: rows.filter((r) => r.g.status === "suspended").length,
  };
  const needle = q.trim().toLowerCase();
  const digits = needle.replace(/\D/g, "");
  const shown = rows.filter((r) => {
    if (f === "active" && r.g.status !== "active") return false;
    if (f === "due" && !(r.sub.due && r.g.status === "active")) return false;
    if (f === "suspended" && r.g.status !== "suspended") return false;
    if (!needle) return true;
    return (
      r.g.name.toLowerCase().includes(needle) ||
      r.g.city.toLowerCase().includes(needle) ||
      (r.owner?.name.toLowerCase().includes(needle) ?? false) ||
      (digits.length >= 3 && [r.g.whatsapp_phone, r.g.phone, r.owner?.phone ?? ""].some((p) => p.includes(digits)))
    );
  });
  const activeMembers = rows.reduce((n, r) => n + (r.st?.active_members ?? 0), 0);
  const month = rows.reduce((n, r) => n + (r.st?.month_collection ?? 0), 0);

  return (
    <>
      <PageHead title="Gyms" sub={`${count.active} active · ${count.suspended} paused`} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Gyms" value={count.all} sub={`${count.active} active`} icon={Building2} tone="brand" href="/admin?f=all" />
        <Tile label="Subscription due" value={count.due} sub="Ending or ended" icon={AlarmClock} tone={count.due ? "warn" : "plain"} href="/admin?f=due" />
        <Tile label="Active members" value={activeMembers} sub="Across all gyms" icon={Users} tone="good" />
        <Tile label="Gyms collected" value={inr(month)} sub="This month, all gyms" icon={IndianRupee} />
      </div>

      <form action="/admin" className="relative mt-5">
        <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input name="q" defaultValue={q} className={`${FIELD} h-12 pl-10`} placeholder="Search gym, city, owner or phone" aria-label="Search gyms" />
        {f !== "all" && <input type="hidden" name="f" value={f} />}
      </form>

      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="tablist" aria-label="Filter gyms">
        {FILTERS.map((x) => {
          const on = f === x.key;
          const href = `/admin?f=${x.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
          return (
            <Link
              key={x.key}
              href={href}
              role="tab"
              aria-selected={on}
              className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold ring-1 transition ${on ? "bg-navy text-white ring-navy" : "bg-white text-slate-600 ring-navy/10 hover:ring-navy/25"}`}
            >
              {x.label}
              <span className={`rounded-full px-1.5 text-[11px] ${on ? "bg-white/20" : "bg-slate-100 text-slate-500"}`}>{count[x.key]}</span>
            </Link>
          );
        })}
      </div>

      {shown.length === 0 ? (
        <div className={`${CARD} mt-4`}>
          <Empty
            icon={Building2}
            title={rows.length === 0 ? "No gyms yet" : "No gyms match"}
            sub={rows.length === 0 ? "Add the first gym with its owner's login. They can sign in straight away." : "Try another search or filter."}
            action={rows.length === 0 ? <Link href="/admin/gyms/new" className={ORANGE}>Add gym</Link> : undefined}
          />
        </div>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map(({ g, st, sub, owner: o }) => (
            <li key={g.id}>
              <Link href={`/admin/gyms/${g.id}`} className={`${CARD} block p-4 transition hover:-translate-y-px hover:shadow-[0_18px_40px_-20px_rgba(16,42,67,0.3)]`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-display text-[17px] font-bold tracking-tight text-navy">{g.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {[g.city, `added ${fmtShort(g.created_at.slice(0, 10))}`].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  {g.status === "suspended" ? <Pill tone="bad">Paused</Pill> : <Pill tone={sub.tone}>{sub.label}</Pill>}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl bg-paper px-3 py-2.5 text-center">
                  <div>
                    <div className="font-display text-lg font-bold text-good">{st?.active_members ?? 0}</div>
                    <div className="text-[11px] text-slate-500">Active</div>
                  </div>
                  <div>
                    <div className="font-display text-lg font-bold text-navy">{st?.members ?? 0}</div>
                    <div className="text-[11px] text-slate-500">Members</div>
                  </div>
                  <div>
                    <div className="truncate font-display text-lg font-bold text-navy">{inr(st?.month_collection ?? 0)}</div>
                    <div className="text-[11px] text-slate-500">This month</div>
                  </div>
                </div>
                <p className="mt-2.5 truncate text-xs text-slate-500">
                  {o ? (
                    <>
                      Owner: <span className="font-semibold text-slate-700">{o.name}</span> · {fmtPhone(o.phone)}
                    </>
                  ) : (
                    "No login yet"
                  )}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
