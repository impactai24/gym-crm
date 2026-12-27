"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ArrowLeft, Barbell, BellRing, CalendarCheck, Chart, PhoneCall, Wallet, IndianRupee, Home, LogOut, MoreHorizontal, Settings, Plates, Plus, UserPlus, Users, X } from "@/components/icons";
import { logoutAction } from "@/lib/actions";
import { closeGymAction } from "@/lib/admin-actions";
import { SMALL_PRIMARY } from "@/lib/look";

const ALL_NAV = [
  { href: "/", label: "Home", icon: Home, exact: true },
  { href: "/members", label: "Members", icon: Users },
  { href: "/attendance", label: "Attendance", icon: CalendarCheck },
  { href: "/reminders", label: "Reminders", icon: BellRing, badge: true },
  // On a phone the first four are the tabs and the rest are under More.
  { href: "/payments", label: "Payments", icon: IndianRupee },
  { href: "/reports", label: "Reports", icon: Chart },
  { href: "/enquiries", label: "Enquiries", icon: PhoneCall },
  { href: "/expenses", label: "Expenses", icon: Wallet },
  { href: "/plans", label: "Plans", icon: Plates },
  { href: "/settings", label: "Settings", icon: Settings },
];

const TABS_ON_PHONE = 4;
/** One line of the side menu is 40px tall with 4px under it: how far the ink pill slides per line. */
const SIDE_LINE = 44;

function isOn(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  if (href === "/members") return pathname.startsWith("/members") && pathname !== "/members/new";
  return pathname.startsWith(href);
}

export default function Shell({
  children,
  gymName,
  reminders,
  attendance,
  adminView,
  notice,
}: {
  children: ReactNode;
  gymName: string;
  reminders: number;
  /** The gym marks attendance (its own choice, in Settings). */
  attendance: boolean;
  /** The super admin has opened this gym: show a bar to go back to the gym list. */
  adminView?: boolean;
  /** A note for the gym, e.g. the software subscription is ending. */
  notice?: string | null;
}) {
  const pathname = usePathname() ?? "/";
  const [more, setMore] = useState(false);
  const NAV = attendance ? ALL_NAV : ALL_NAV.filter((n) => n.href !== "/attendance");
  const inMore = NAV.slice(TABS_ON_PHONE).some((n) => isOn(pathname, n.href));

  const at = NAV.findIndex((n) => isOn(pathname, n.href, n.exact));

  return (
    <div className="lg:flex">
      {/* Computer: side menu */}
      <aside className="no-print sticky top-0 hidden h-[100dvh] w-64 shrink-0 flex-col border-r border-line bg-paper-2/70 lg:flex">
        <div className="flex h-[72px] shrink-0 items-center px-5">
          <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label="Home">
            <Barbell size={30} className="text-ink" />
            <span className="min-w-0">
              <span className="block truncate font-display text-[16px] font-semibold leading-tight  text-ink">{gymName}</span>
              <span className="block text-[13px] text-slate-500">Gym Manager</span>
            </span>
          </Link>
        </div>
        <nav className="flex flex-1 flex-col overflow-y-auto px-3 pb-4" aria-label="Main">
          <Link href="/members/new" className={"btn btn-primary mb-3 h-10 shrink-0 px-4 text-[15px]"}>
            <UserPlus size={16} /> New admission
          </Link>
          <div className="relative flex flex-col gap-1">
            <span aria-hidden="true" className="side-slide" style={{ transform: `translateY(${Math.max(at, 0) * SIDE_LINE}px)`, opacity: at < 0 ? 0 : 1 }} />
            {NAV.map((n, i) => {
              const on = i === at;
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={on ? "page" : undefined}
                  className={`relative z-10 flex h-10 items-center gap-2.5 rounded-full px-3.5 pt-[0.12em] text-[15px] ${on ? "font-semibold text-paper" : "font-medium text-slate-700 hover:bg-paper-3/70 hover:text-ink"}`}
                >
                  <n.icon size={17} strokeWidth={1.8} />
                  <span className="flex-1 truncate">{n.label}</span>
                  {n.badge && reminders > 0 && <span className="mr-1 rounded-full bg-rose-600 px-1.5 text-[12px] font-semibold leading-[18px] text-white">{reminders}</span>}
                </Link>
              );
            })}
          </div>
          <form action={logoutAction} className="mt-auto pt-3">
            <button className="flex h-10 w-full items-center gap-2.5 rounded-full px-3.5 pt-[0.12em] text-[15px] font-medium text-slate-600 hover:bg-paper-3/70 hover:text-ink">
              <LogOut size={17} strokeWidth={1.8} />
              Sign out
            </button>
          </form>
        </nav>
      </aside>

      {/* Phone: top bar */}
      <header className="no-print sticky top-0 z-30 flex h-[56px] items-center justify-between gap-3 border-b border-line bg-paper/95 px-4 backdrop-blur-xl lg:hidden">
        <Link href="/" className="flex min-w-0 items-center gap-2" aria-label={`${gymName}, home`}>
          <Barbell size={26} className="text-ink" />
          <span className="truncate font-display text-[16px] font-semibold  text-navy">{gymName}</span>
        </Link>
        {/* Hidden on the admission page itself, where it would lead nowhere. */}
        {pathname !== "/members/new" && (
          <Link href="/members/new" className={`${SMALL_PRIMARY} shrink-0`}>
            <Plus size={15} strokeWidth={2.2} /> Admission
          </Link>
        )}
      </header>

      <div className="min-w-0 flex-1">
        {adminView && (
          <form action={closeGymAction} className="no-print flex items-center justify-between gap-3 bg-navy px-4 py-2 text-[15px] text-white sm:px-8">
            <span className="min-w-0 truncate">Super admin view of {gymName}</span>
            <button className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-white/40 px-3 text-[14px] font-semibold hover:border-white">
              <ArrowLeft size={16} /> All gyms
            </button>
          </form>
        )}
        {notice && <p className="no-print bg-amber-50 px-4 py-3 text-[15px] text-amber-900 sm:px-8">{notice}</p>}
        <main className="max-w-[1240px] px-4 pb-28 pt-5 sm:px-8 sm:pt-8 lg:pb-10"><div key={pathname} className="page-in">{children}</div></main>
      </div>

      {/* Phone: bottom tabs */}
      <nav className="no-print pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 backdrop-blur-xl lg:hidden" aria-label="Main">
        <div className="grid grid-cols-5">
          {NAV.slice(0, TABS_ON_PHONE).map((n) => {
            const on = isOn(pathname, n.href, n.exact);
            return (
              <Link key={n.href} href={n.href} className={`relative flex h-16 flex-col items-center justify-center gap-0.5 text-[12px] ${on ? "font-semibold text-navy" : "font-medium text-slate-600"}`}>
                <span className={`flex h-7 w-10 items-center justify-center rounded-full transition-colors ${on ? "bg-ink text-paper" : ""}`}>
                  <n.icon size={21} />
                </span>
                {n.label}
                {n.badge && reminders > 0 && (
                  <span className="absolute right-[calc(50%-20px)] top-1 min-w-[18px] rounded-full bg-rose-600 px-1 py-[3px] text-center text-[12px] font-semibold leading-none text-white">{reminders}</span>
                )}
              </Link>
            );
          })}
          <button type="button" onClick={() => setMore(true)} className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[12px] ${inMore ? "font-semibold text-navy" : "font-medium text-slate-600"}`}>
            <span className={`flex h-7 w-10 items-center justify-center rounded-full transition-colors ${inMore ? "bg-ink text-paper" : ""}`}>
              <MoreHorizontal size={21} />
            </span>
            More
          </button>
        </div>
      </nav>
      {more && (
        <div className="fixed inset-0 z-50 flex items-end bg-navy/40 lg:hidden" onClick={() => setMore(false)}>
          <div className="pb-safe w-full rounded-t-[24px] bg-card p-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between px-2">
              <span className="font-display text-[18px] font-semibold text-navy">More</span>
              <button type="button" aria-label="Close" onClick={() => setMore(false)} className="flex size-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100">
                <X size={18} />
              </button>
            </div>
            {NAV.slice(TABS_ON_PHONE).map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setMore(false)} className="flex h-12 items-center gap-3 rounded-xl px-3 text-[15px] font-medium text-slate-700 hover:bg-slate-50">
                <n.icon size={19} /> {n.label}
              </Link>
            ))}
            <form action={logoutAction}>
              <button className="flex h-12 w-full items-center gap-3 rounded-xl px-3 text-[15px] font-medium text-slate-700 hover:bg-slate-50">
                <LogOut size={19} /> Sign out
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
