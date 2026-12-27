"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Search, UserPlus } from "@/components/icons";
import { RenewButton, CollectButton, WhatsAppButton, type DueLite, type LatestLite } from "@/components/actions-ui";
import { Avatar, Empty, Status, PriceLine } from "@/components/ui";
import { fmtDate } from "@/lib/dates";
import { CARD, FIELD, PRIMARY, SECONDARY, TABS, tab } from "@/lib/look";
import { inr } from "@/lib/money";
import { fmtPhone, normalizePhone } from "@/lib/phone";
import { STATUS_TONE, statusText, type Status as StatusKey } from "@/lib/status";
import type { Plan } from "@/lib/types";

export interface Row {
  member: { id: string; name: string; phone: string; photo_path: string | null; joined_on: string };
  status: StatusKey;
  daysLeft: number | null;
  due: number;
  plan: { name: string; end_date: string; list: number; final: number } | null;
  latest: LatestLite | null;
  dues: DueLite[];
  renewal: { kind: "expiring" | "expired"; href: string; membershipId: string | null } | null;
  duesHref: string | null;
  pausedTill: string | null;
  /** Stopped coming (only when the gym marks attendance). */
  away: number | null;
}

const FILTERS: { key: string; label: string; test: (r: Row) => boolean }[] = [
  { key: "all", label: "All", test: (r) => r.status !== "left" },
  { key: "active", label: "Active", test: (r) => r.status === "active" || r.status === "expiring" },
  { key: "expiring", label: "Ending soon", test: (r) => r.status === "expiring" },
  { key: "expired", label: "Expired", test: (r) => r.status === "expired" },
  { key: "dues", label: "Fees due", test: (r) => r.status !== "left" && r.due > 0 },
  { key: "paused", label: "Paused", test: (r) => r.pausedTill !== null && r.status !== "left" },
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

  // On a phone the tabs scroll sideways: bring the picked one into view (e.g. arriving from "Fees due" on Home).
  const tabs = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = tabs.current;
    const on = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && on) row.scrollTo({ left: on.offsetLeft - row.offsetLeft - row.clientWidth / 2 + on.clientWidth / 2 });
  }, [status]);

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
          <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} className={`${FIELD} pl-10`} placeholder="Search name or phone" aria-label="Search members" />
        </div>
        <div className="flex gap-2">
          <select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)} className={`${FIELD} !w-auto flex-1 !rounded-full sm:flex-none`} aria-label="Sort">
            {Object.entries(SORTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
          <a href="/api/export/members" className={`${SECONDARY} !h-11`} title="Download all members as a spreadsheet (CSV)">
            <Download size={15} /> <span className="hidden sm:inline">Excel</span>
          </a>
        </div>
      </div>

      <div ref={tabs} className={TABS}>
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => pick(f.key)}
            aria-pressed={status === f.key && !query}
            className={tab(status === f.key && !query)}
          >
            {f.label} <span className="font-normal opacity-70">{counts[f.key]}</span>
          </button>
        ))}
      </div>

      <section className={`${CARD} overflow-hidden`}>
        {shown.length === 0 ? (
          rows.length === 0 ? (
            <Empty
              art="members"
              title="No members yet"
              sub="Add your first member with a new admission."
              action={
                <Link href="/members/new" className={PRIMARY}>
                  <UserPlus size={16} /> New admission
                </Link>
              }
            />
          ) : (
            <Empty art="search" title="Nobody found" sub={query ? `No member matches "${query}".` : "No members in this list."} />
          )
        ) : (
          <ul>
            {shown.slice(0, limit).map((r) => (
              <li
                key={r.member.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 border-b border-line px-4 py-3 last:border-b-0 hover:bg-slate-50 sm:px-5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,0.9fr)_minmax(0,1fr)_256px] md:items-center md:gap-3 md:py-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar member={r.member} />
                  <div className="min-w-0">
                    <Link href={`/members/${r.member.id}`} className="block truncate font-semibold text-slate-900 hover:text-accent-dim hover:underline">
                      {r.member.name}
                    </Link>
                    <a href={`tel:+91${r.member.phone}`} className="text-[14px] text-slate-500 hover:text-accent-dim">
                      <span className="whitespace-nowrap">{fmtPhone(r.member.phone)}</span>
                    </a>
                  </div>
                </div>
                {/* Phone: status sits beside the name. Computer: it is the third column. */}
                <div className="shrink-0 text-right md:order-3 md:text-left">
                  <Status tone={STATUS_TONE[r.status]}>{statusText(r.status, r.daysLeft)}</Status>
                  {r.pausedTill && r.status !== "left" && <div className="text-[14px] font-semibold text-ink">Paused till {fmtDate(r.pausedTill)}</div>}
                  {r.away !== null && <div className="text-[14px] font-semibold text-rose-700">{r.away} days away</div>}
                  {r.plan && <div className="mt-1 text-[14px] text-slate-500">till {fmtDate(r.plan.end_date)}</div>}
                  {r.due > 0 && <div className="mt-0.5 hidden text-[14px] font-semibold text-amber-700 md:block">{inr(r.due)} due</div>}
                </div>
                <div className="col-span-2 flex min-w-0 items-baseline gap-2 text-[14px] md:order-2 md:col-span-1 md:block">
                  {r.plan ? (
                    <>
                      <div className="truncate font-medium text-slate-800">{r.plan.name}</div>
                      <div className="shrink-0 text-[14px]">
                        <PriceLine list={r.plan.list} final={r.plan.final} compact />
                      </div>
                    </>
                  ) : (
                    <span className="text-slate-500">No plan</span>
                  )}
                  {r.due > 0 && <span className="ml-auto shrink-0 text-[14px] font-semibold text-amber-700 md:hidden">{inr(r.due)} due</span>}
                </div>
                <div className="col-span-2 flex flex-wrap items-center gap-2 md:order-4 md:col-span-1 md:justify-end">
                  {r.renewal && (r.status === "expiring" || r.status === "expired") && (
                    <WhatsAppButton href={r.renewal.href} memberId={r.member.id} membershipId={r.renewal.membershipId} kind={r.renewal.kind} label="Remind" sentLabel="Sent" />
                  )}
                  <RenewButton member={r.member} latest={r.latest} oldDue={r.due} plans={plans} today={today} label={r.plan ? "Renew" : "Add plan"} />
                  {r.due > 0 && r.status !== "left" && (
                    <span className="md:order-first">
                      <CollectButton member={r.member} dues={r.dues} today={today} />
                    </span>
                  )}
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
        <p className="mt-3 text-center text-[14px] text-slate-500">
          {Math.min(limit, shown.length)} of {shown.length} shown
        </p>
      )}
    </>
  );
}
