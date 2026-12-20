"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Download, Search, UserPlus, Users } from "lucide-react";
import { RenewButton, CollectButton, WhatsAppButton, type DueLite, type LatestLite } from "@/components/actions-ui";
import { Avatar, Empty, Pill, PriceLine } from "@/components/ui";
import { fmtDate } from "@/lib/dates";
import { CARD, FIELD, ORANGE, SECONDARY } from "@/lib/look";
import { inr } from "@/lib/money";
import { fmtPhone, normalizePhone } from "@/lib/phone";
import { STATUS_TONE, statusText, type Status } from "@/lib/status";
import type { Plan } from "@/lib/types";

export interface Row {
  member: { id: string; name: string; phone: string; photo_path: string | null; joined_on: string };
  status: Status;
  daysLeft: number | null;
  due: number;
  plan: { name: string; end_date: string; list: number; final: number } | null;
  latest: LatestLite | null;
  dues: DueLite[];
  renewal: { kind: "expiring" | "expired"; href: string; membershipId: string | null } | null;
  duesHref: string | null;
}

const FILTERS: { key: string; label: string; test: (r: Row) => boolean }[] = [
  { key: "all", label: "All", test: (r) => r.status !== "left" },
  { key: "active", label: "Active", test: (r) => r.status === "active" || r.status === "expiring" },
  { key: "expiring", label: "Expiring soon", test: (r) => r.status === "expiring" },
  { key: "expired", label: "Expired", test: (r) => r.status === "expired" },
  { key: "dues", label: "Fees due", test: (r) => r.status !== "left" && r.due > 0 },
  { key: "none", label: "No plan", test: (r) => r.status === "none" },
  { key: "left", label: "Left gym", test: (r) => r.status === "left" },
];

const PAGE = 40;

const SORTS = {
  ending: { label: "Ending soonest", fn: (a: Row, b: Row) => (a.plan?.end_date ?? "9999").localeCompare(b.plan?.end_date ?? "9999") },
  name: { label: "Name A–Z", fn: (a: Row, b: Row) => a.member.name.localeCompare(b.member.name) },
  newest: { label: "Newest first", fn: (a: Row, b: Row) => b.member.joined_on.localeCompare(a.member.joined_on) },
};

export default function MembersView({ rows, plans, today, initialQuery, initialStatus }: { rows: Row[]; plans: Plan[]; today: string; initialQuery: string; initialStatus: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState(FILTERS.some((f) => f.key === initialStatus) ? initialStatus : "all");
  const [sort, setSort] = useState<keyof typeof SORTS>(initialStatus === "expired" ? "ending" : "ending");

  // A big gym's list is drawn a page at a time, so the phone stays quick.
  const [limit, setLimit] = useState(PAGE);
  useEffect(() => setLimit(PAGE), [query, status, sort]);

  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f.key, rows.filter(f.test).length])), [rows]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = normalizePhone(q);
    const filter = FILTERS.find((f) => f.key === status) ?? FILTERS[0]!;
    // A search looks through everyone, including members who left, so nobody is "missing".
    const base = q ? rows : rows.filter(filter.test);
    return base
      .filter((r) => !q || r.member.name.toLowerCase().includes(q) || (digits.length >= 3 && r.member.phone.includes(digits)))
      .sort(status === "expired" && sort === "ending" ? (a, b) => SORTS.ending.fn(b, a) : SORTS[sort].fn);
  }, [rows, query, status, sort]);

  function pick(key: string) {
    setStatus(key);
    const url = new URL(window.location.href);
    url.searchParams.set("status", key);
    url.searchParams.delete("q");
    setQuery("");
    window.history.replaceState(null, "", url);
  }

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} className={`${FIELD} pl-10`} placeholder="Search name or phone" aria-label="Search members" />
        </div>
        <div className="flex gap-2">
          <select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)} className={`${FIELD} w-auto`} aria-label="Sort">
            {Object.entries(SORTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
          <a href="/api/export/members" className={SECONDARY} title="Download all members as a spreadsheet (CSV)">
            <Download size={15} /> <span className="hidden sm:inline">Excel</span>
          </a>
        </div>
      </div>

      <div className="no-scrollbar -mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => pick(f.key)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold ring-1 transition ${
              status === f.key && !query ? "bg-accent text-white ring-accent" : "bg-white text-navy/70 ring-navy/10 hover:ring-navy/25"
            }`}
          >
            {f.label} <span className="ml-0.5 opacity-70">{counts[f.key]}</span>
          </button>
        ))}
      </div>

      <section className={`${CARD} overflow-hidden`}>
        {shown.length === 0 ? (
          rows.length === 0 ? (
            <Empty
              icon={Users}
              title="No members yet"
              sub="Add your first member with a new admission."
              action={
                <Link href="/members/new" className={ORANGE}>
                  <UserPlus size={16} /> New admission
                </Link>
              }
            />
          ) : (
            <Empty icon={Search} title="Nobody found" sub={query ? `No member matches "${query}".` : "No members in this list."} />
          )
        ) : (
          <ul>
            {shown.slice(0, limit).map((r) => (
              <li
                key={r.member.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 border-b border-navy/[0.05] px-4 py-3 last:border-b-0 hover:bg-[#F5F9FD] sm:px-5 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.9fr)_auto] md:items-center md:gap-3 md:py-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar member={r.member} />
                  <div className="min-w-0">
                    <Link href={`/members/${r.member.id}`} className="block truncate font-semibold text-slate-900 hover:text-accent-dim hover:underline">
                      {r.member.name}
                    </Link>
                    <a href={`tel:+91${r.member.phone}`} className="text-xs text-slate-500 hover:text-accent-dim">
                      {fmtPhone(r.member.phone)}
                    </a>
                  </div>
                </div>
                {/* Phone: status sits beside the name. Computer: it is the third column. */}
                <div className="shrink-0 text-right md:order-3 md:text-left">
                  <Pill tone={STATUS_TONE[r.status]}>{statusText(r.status, r.daysLeft)}</Pill>
                  {r.plan && <div className="mt-1 text-xs text-slate-500">till {fmtDate(r.plan.end_date)}</div>}
                  {r.due > 0 && <div className="mt-0.5 hidden text-xs font-semibold text-amber-700 md:block">{inr(r.due)} due</div>}
                </div>
                <div className="col-span-2 flex min-w-0 items-baseline gap-2 text-[13px] md:order-2 md:col-span-1 md:block">
                  {r.plan ? (
                    <>
                      <div className="truncate font-medium text-slate-800">{r.plan.name}</div>
                      <div className="shrink-0 text-xs">
                        <PriceLine list={r.plan.list} final={r.plan.final} compact />
                      </div>
                    </>
                  ) : (
                    <span className="text-slate-400">No plan</span>
                  )}
                  {r.due > 0 && <span className="ml-auto shrink-0 text-xs font-semibold text-amber-700 md:hidden">{inr(r.due)} due</span>}
                </div>
                <div className="col-span-2 flex flex-wrap items-center gap-2 md:order-4 md:col-span-1 md:justify-end">
                  {r.renewal && (r.status === "expiring" || r.status === "expired") && (
                    <WhatsAppButton href={r.renewal.href} memberId={r.member.id} membershipId={r.renewal.membershipId} kind={r.renewal.kind} label="Remind" sentLabel="Sent" />
                  )}
                  {r.due > 0 && r.status !== "left" && <CollectButton member={r.member} dues={r.dues} today={today} />}
                  <RenewButton member={r.member} latest={r.latest} oldDue={r.due} plans={plans} today={today} label={r.plan ? "Renew" : "Add plan"} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      {shown.length > limit && (
        <button type="button" className={`${SECONDARY} mt-3 h-11 w-full`} onClick={() => setLimit((n) => n + PAGE)}>
          Show {Math.min(PAGE, shown.length - limit)} more
        </button>
      )}
      {shown.length > 0 && (
        <p className="mt-3 text-center text-xs text-slate-500">
          {Math.min(limit, shown.length)} of {shown.length} shown
        </p>
      )}
    </>
  );
}
