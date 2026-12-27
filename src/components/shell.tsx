"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ArrowLeft, BellRing, CalendarCheck, Chart, PhoneCall, Wallet, IndianRupee, Home, LogOut, MoreHorizontal, Settings, Plates, Plus, UserPlus, Users, X } from "@/components/icons";
import { logoutAction } from "@/lib/actions";
import { closeGymAction } from "@/lib/admin-actions";

const ALL_NAV = [
  { href: "/", label: "Home", icon: Home, exact: true },
  { href: "/members", label: "Members", icon: Users },
  { href: "/attendance", label: "Attendance", icon: CalendarCheck },
  { href: "/reminders", label: "Reminders", icon: BellRing, badge: true },
  { href: "/payments", label: "Payments", icon: IndianRupee },
  { href: "/reports", label: "Reports", icon: Chart },
  { href: "/enquiries", label: "Enquiries", icon: PhoneCall },
  { href: "/expenses", label: "Expenses", icon: Wallet },
  { href: "/plans", label: "Plans", icon: Plates },
  { href: "/settings", label: "Settings", icon: Settings },
];

/** On a phone: two tabs, the + for a new admission, Reminders and More. Everything else is under More. */
const PHONE_TABS = ["/", "/members", "/reminders"];
const MORE_AT = 4;
/** One line of the side menu is 40px tall with 4px under it: how far the pale blue block slides per line. */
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
  const tabs = NAV.filter((n) => PHONE_TABS.includes(n.href));
  const underMore = NAV.filter((n) => !PHONE_TABS.includes(n.href));

  const at = NAV.findIndex((n) => isOn(pathname, n.href, n.exact));
  // Where the pill sits in the bar: 0 Home, 1 Members, 2 is the +, 3 Reminders, 4 More. None on the admission page.
  const place = (href: string) => (href === "/reminders" ? 3 : PHONE_TABS.indexOf(href));
  const tabAt = at < 0 ? -1 : PHONE_TABS.includes(NAV[at]!.href) ? place(NAV[at]!.href) : MORE_AT;
  const dockItem = (on: boolean) => `relative flex h-[52px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] tracking-[-0.02em] transition-colors ${on ? "font-semibold text-white" : "font-medium text-slate-600"}`;

  return (
    <div className="lg:flex">
      {/* Computer: side menu */}
      <aside className="no-print sticky top-0 hidden h-[100dvh] w-64 shrink-0 flex-col border-r border-line bg-card lg:flex">
        <div className="flex h-[72px] shrink-0 items-center px-5">
          <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label="Home">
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
                  className={`relative z-10 flex h-10 items-center gap-2.5 rounded-[14px] px-3.5 text-[15px] ${on ? "font-semibold text-ink" : "font-medium text-slate-700 hover:bg-paper-3/70 hover:text-ink"}`}
                >
                  <n.icon size={17} strokeWidth={1.8} />
                  <span className="flex-1 truncate">{n.label}</span>
                  {n.badge && reminders > 0 && <span className="mr-1 rounded-full bg-amber-200 px-1.5 text-[12px] font-semibold leading-[18px] text-navy">{reminders}</span>}
                </Link>
              );
            })}
          </div>
          <form action={logoutAction} className="mt-auto pt-3">
            <button className="flex h-10 w-full items-center gap-2.5 rounded-[14px] px-3.5 text-[15px] font-medium text-slate-600 hover:bg-paper-3/70 hover:text-ink">
              <LogOut size={17} strokeWidth={1.8} />
              Sign out
            </button>
          </form>
        </nav>
      </aside>

      {/* Phone: the gym's name, nothing else */}
      <header className="no-print sticky top-0 z-30 flex h-[52px] items-center justify-center border-b border-line bg-card/95 px-6 backdrop-blur-xl lg:hidden">
        <Link href="/" className="truncate font-display text-[17px] font-semibold text-ink" aria-label={`${gymName}, home`}>
          {gymName}
        </Link>
      </header>

      <div className="min-w-0 flex-1">
        {adminView && (
          <form action={closeGymAction} className="no-print flex items-center justify-between gap-3 bg-navy px-4 py-2 text-[15px] text-white sm:px-8">
            <span className="min-w-0 truncate">Super admin view of {gymName}</span>
            <button className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[11px] border border-white/40 px-3 text-[14px] font-semibold hover:border-white">
              <ArrowLeft size={16} /> All gyms
            </button>
          </form>
        )}
        {notice && <p className="no-print bg-amber-50 px-4 py-3 text-[15px] text-amber-900 sm:px-8">{notice}</p>}
        <main className="max-w-[1240px] px-4 pb-32 pt-5 sm:px-8 sm:pt-8 lg:pb-10"><div key={pathname} className="page-in">{children}</div></main>
      </div>

      {/* Phone: a floating bar */}
      <nav className="no-print fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-[460px] lg:hidden" aria-label="Main">
        <div className="dock">
          <div className="relative col-span-5 grid grid-cols-[1fr_1fr_52px_1fr_1fr]">
            <span aria-hidden="true" className="dock-slide" style={{ transform: tabAt > 2 ? `translateX(calc(${(tabAt - 1) * 100}% + 52px))` : `translateX(${Math.max(tabAt, 0) * 100}%)`, opacity: tabAt < 0 ? 0 : 1 }} />
            {tabs.map((n) => {
              const on = place(n.href) === tabAt;
              return (
                <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} style={{ gridColumn: place(n.href) + 1, gridRow: 1 }} className={dockItem(on)}>
                  <n.icon size={20} />
                  {n.label}
                  {n.badge && reminders > 0 && (
                    <span className="absolute left-[calc(50%+5px)] top-1 min-w-[17px] rounded-full bg-amber-200 px-1 py-[3px] text-center text-[11px] font-bold leading-none text-navy">{reminders}</span>
                  )}
                </Link>
              );
            })}
            <Link href="/members/new" aria-label="New admission" style={{ gridColumn: 3, gridRow: 1 }} className="dock-add">
              <Plus size={22} strokeWidth={2.2} />
            </Link>
            <button type="button" onClick={() => setMore(true)} aria-expanded={more} style={{ gridColumn: MORE_AT + 1, gridRow: 1 }} className={dockItem(tabAt === MORE_AT)}>
              <MoreHorizontal size={20} />
              More
            </button>
          </div>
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
            {underMore.map((n) => (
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
