"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { WhatsAppButton } from "@/components/actions-ui";
import { CheckInButton } from "@/components/check-in";
import { ArrowLeft, ChevronRight, Search } from "@/components/icons";
import { Avatar, Empty, SendFrom, Status } from "@/components/ui";
import { addDays, fmtShort } from "@/lib/dates";
import { CARD, FIELD, ROW_NOTE, SECONDARY, TABS, tab } from "@/lib/look";
import { inr } from "@/lib/money";
import { fmtPhone, normalizePhone } from "@/lib/phone";
import { STATUS_TONE, statusText, type Status as StatusKey } from "@/lib/status";

export interface VisitRow {
  member: { id: string; name: string; phone: string; photo_path: string | null };
  status: StatusKey;
  daysLeft: number | null;
  due: number;
  pausedTill: string | null;
  came: boolean;
  time: string | null;
  /** Their plan covers this day. */
  expected: boolean;
  away: boolean;
  daysAway: number | null;
  lastVisit: string | null;
  awayHref: string | null;
  messagedOn: string | null;
}

const PAGE = 40;

export default function AttendanceView({
  rows,
  day,
  today,
  initialShow,
  awayDays,
  started,
  windowDays,
  sendFrom,
}: {
  rows: VisitRow[];
  day: string;
  today: string;
  initialShow: string;
  awayDays: number;
  /** False until the gym has marked its first visit. */
  started: boolean;
  windowDays: number;
  sendFrom: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const isToday = day === today;
  const TABS_LIST = [
    { key: "to-come", label: isToday ? "Not yet in" : "Did not come", test: (r: VisitRow) => r.expected && !r.came },
    { key: "came", label: "Came", test: (r: VisitRow) => r.came },
    // Counted up to today, so it has no meaning on an older day.
    ...(isToday ? [{ key: "away", label: `Not coming ${awayDays}+ days`, test: (r: VisitRow) => r.away }] : []),
    { key: "all", label: "Everyone", test: () => true },
  ];
  const [show, setShow] = useState(TABS_LIST.some((t) => t.key === initialShow) ? initialShow : "to-come");
  const [limit, setLimit] = useState(PAGE);
  useEffect(() => setLimit(PAGE), [query, show]);

  const q = query.trim().toLowerCase();
  const digits = normalizePhone(q);
  const shown = useMemo(() => {
    const t = TABS_LIST.find((x) => x.key === show)!;
    // A search looks through everyone, so a member standing at the desk is always found.
    const list = q ? rows.filter((r) => r.member.name.toLowerCase().includes(q) || (digits.length >= 3 && r.member.phone.includes(digits))) : rows.filter(t.test);
    return show === "away" && !q ? [...list].sort((a, b) => (b.daysAway ?? 0) - (a.daysAway ?? 0)) : list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, show, q, digits]);

  const go = (d: string) => router.push(d >= today ? "/attendance" : `/attendance?day=${d}`);
  const arrow = `${SECONDARY} !px-0 w-10 shrink-0`;

  return (
    <>
      <div className="mb-3 flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} className={`${FIELD} !rounded-full pl-10`} placeholder="Search name or phone to mark" aria-label="Search members" />
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className={arrow} aria-label="Day before" onClick={() => go(addDays(day, -1))} disabled={day <= addDays(today, -60)}>
            <ArrowLeft size={17} />
          </button>
          <input type="date" value={day} min={addDays(today, -60)} max={today} onChange={(e) => e.target.value && go(e.target.value)} className={`${FIELD} !rounded-full text-center md:!w-auto`} aria-label="Day" />
          <button type="button" className={arrow} aria-label="Day after" onClick={() => go(addDays(day, 1))} disabled={isToday}>
            <ArrowLeft size={17} className="rotate-180" />
          </button>
          {!isToday && (
            <button type="button" className={SECONDARY} onClick={() => go(today)}>
              Today
            </button>
          )}
        </div>
      </div>

      <div className={TABS}>
        {TABS_LIST.map((t) => (
          <button key={t.key} type="button" aria-pressed={show === t.key && !q} onClick={() => (setShow(t.key), setQuery(""))} className={tab(show === t.key && !q)}>
            {t.label} <span className="font-normal text-slate-500">{rows.filter(t.test).length}</span>
          </button>
        ))}
      </div>
      {show === "away" && !q && shown.length > 0 && <SendFrom phone={sendFrom} className="mb-3" />}

      <section className={`${CARD} overflow-hidden`}>
        {shown.length === 0 ? (
          q ? (
            <Empty art="search" title="Nobody found" sub={`No member matches "${query}".`} />
          ) : rows.length === 0 ? (
            <Empty art="members" title="No members yet" sub="Add a member first, then mark them here when they come." />
          ) : show === "came" ? (
            <Empty art="members" title={isToday ? "Nobody marked yet today" : "Nobody was marked on this day"} sub="Press Mark in when a member comes." />
          ) : show === "away" ? (
            <Empty art="done" title={started ? "Everyone is coming" : "Start marking attendance"} sub={started ? `No member on a running plan has been away ${awayDays} days or more.` : `Mark members in each day. Anyone who then stays away ${awayDays} days shows here.`} />
          ) : (
            <Empty art="done" title="Everyone has come" sub="No member with a running plan is left to mark." />
          )
        ) : (
          <ul>
            {shown.slice(0, limit).map((r) => (
              <li key={r.member.id} className="flex flex-col gap-2.5 border-b border-line px-4 py-3 last:border-b-0 sm:px-5">
                <div className="flex items-center gap-3">
                  <Avatar member={r.member} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/members/${r.member.id}`} className="block truncate font-semibold text-slate-900 hover:text-accent-dim hover:underline">
                      {r.member.name}
                    </Link>
                    <div className="flex flex-wrap items-center gap-x-2.5 text-[13px] text-slate-600">
                      {r.away && show === "away" ? (
                        <span className="font-semibold text-[#B02A1E]">
                          {r.daysAway! >= windowDays ? `${windowDays}+` : r.daysAway} days away
                        </span>
                      ) : r.pausedTill ? (
                        <Status tone="brand">Paused till {fmtShort(r.pausedTill)}</Status>
                      ) : (
                        <Status tone={STATUS_TONE[r.status]}>{statusText(r.status, r.daysLeft)}</Status>
                      )}
                      {r.due > 0 && <span className="font-semibold text-[#8A5A00]">{inr(r.due)} due</span>}
                      {show === "away" && <span>{r.lastVisit ? `last came ${fmtShort(r.lastVisit)}` : "never marked in"}</span>}
                    </div>
                  </div>
                  <CheckInButton memberId={r.member.id} name={r.member.name} day={day} came={r.came} time={r.time} />
                </div>
                {show === "away" && !q && r.awayHref && (
                  <div className="flex items-center gap-2 pl-[52px]">
                    <WhatsAppButton href={r.awayHref} memberId={r.member.id} membershipId={null} kind="absent" label="Message" sentLabel="Sent" />
                    <a href={`tel:+91${r.member.phone}`} className="text-[13px] font-semibold text-accent hover:underline [@media(pointer:coarse)]:py-2">
                      Call {fmtPhone(r.member.phone)}
                    </a>
                    {r.messagedOn && <span className={`${ROW_NOTE} sm:!order-last sm:!ml-auto`}>Sent {fmtShort(r.messagedOn)}</span>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      {shown.length > limit && (
        <button type="button" className={`${SECONDARY} mt-3 h-11 w-full`} onClick={() => setLimit((n) => n + PAGE)}>
          Show {Math.min(PAGE, shown.length - limit)} more <ChevronRight size={15} className="rotate-90" />
        </button>
      )}
    </>
  );
}
