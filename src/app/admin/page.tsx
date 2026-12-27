import Link from "next/link";
import { Search } from "@/components/icons";
import { Empty, PageHead, Status, Figure, Figures } from "@/components/ui";
import { requireSuper } from "@/lib/auth";
import { fmtShort, todayIST } from "@/lib/dates";
import { CARD, FIELD, PRIMARY, TABS, tab } from "@/lib/look";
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
      <PageHead title="Gyms" art="gyms" sub={`${count.active} active, ${count.suspended} paused`} />

      <Figures cols="grid-cols-2 lg:grid-cols-4">
        <Figure label="Gyms" value={count.all} sub={`${count.active} active`} href="/admin?f=all" />
        <Figure label="Subscription due" value={count.due} sub="Ending or ended" tone={count.due ? "warn" : "plain"} href="/admin?f=due" />
        <Figure label="Active members" value={activeMembers} sub="Across all gyms" />
        <Figure label="Gyms collected" value={inr(month)} sub="This month, all gyms" />
      </Figures>

      <form action="/admin" className="relative mt-5">
        <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
        <input name="q" defaultValue={q} className={`${FIELD} h-12 !rounded-full pl-10`} placeholder="Search gym, city, owner or phone" aria-label="Search gyms" />
        {f !== "all" && <input type="hidden" name="f" value={f} />}
      </form>

      <div className={`${TABS} mt-2`} role="tablist" aria-label="Filter gyms">
        {FILTERS.map((x) => {
          const on = f === x.key;
          const href = `/admin?f=${x.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
          return (
            <Link
              key={x.key}
              href={href}
              role="tab"
              aria-selected={on}
              className={tab(on)}
            >
              {x.label}
              <span className="font-normal opacity-70">{count[x.key]}</span>
            </Link>
          );
        })}
      </div>

      {shown.length === 0 ? (
        <div className={`${CARD} mt-4`}>
          <Empty
            art={rows.length === 0 ? "gyms" : "search"}
            title={rows.length === 0 ? "No gyms yet" : "No gyms match"}
            sub={rows.length === 0 ? "Add the first gym with its owner's login. They can sign in straight away." : "Try another search or filter."}
            action={rows.length === 0 ? <Link href="/admin/gyms/new" className={PRIMARY}>Add gym</Link> : undefined}
          />
        </div>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map(({ g, st, sub, owner: o }) => (
            <li key={g.id}>
              <Link href={`/admin/gyms/${g.id}`} className={`${CARD} tile-lift block h-full p-4 sm:p-5`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-display text-[18px] font-semibold leading-tight text-navy">{g.name}</p>
                    <p className="truncate text-[14px] text-slate-500">
                      {[g.city, `added ${fmtShort(g.created_at.slice(0, 10))}`].filter(Boolean).join(", ")}
                    </p>
                  </div>
                  {g.status === "suspended" ? <Status tone="bad">Paused</Status> : <Status tone={sub.tone}>{sub.label}</Status>}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-3">
                  <div>
                    <div className="font-display text-[20px] font-semibold leading-tight text-good">{st?.active_members ?? 0}</div>
                    <div className="text-[14px] text-slate-600">Active</div>
                  </div>
                  <div>
                    <div className="font-display text-[20px] font-semibold leading-tight text-navy">{st?.members ?? 0}</div>
                    <div className="text-[14px] text-slate-600">Members</div>
                  </div>
                  <div>
                    <div className="truncate font-display text-[20px] font-semibold leading-tight text-navy">{inr(st?.month_collection ?? 0)}</div>
                    <div className="text-[14px] text-slate-600">This month</div>
                  </div>
                </div>
                <p className="mt-2.5 truncate text-[14px] text-slate-500">
                  {o ? (
                    <>
                      Owner: <span className="font-semibold text-slate-700">{o.name}</span>, {fmtPhone(o.phone)}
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
