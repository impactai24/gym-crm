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
  // On a phone the first four are the tabs and the rest are under More.
  { href: "/payments", label: "Payments", icon: IndianRupee },
  { href: "/reports", label: "Reports", icon: Chart },
  { href: "/enquiries", label: "Enquiries", icon: PhoneCall },
  { href: "/expenses", label: "Expenses", icon: Wallet },
  { href: "/plans", label: "Plans", icon: Plates },
  { href: "/settings", label: "Settings", icon: Settings },
];

const TABS_ON_PHONE = 4;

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

  const logo = (
    <Link href="/" className="flex min-w-0 items-center" aria-label="Home">
      <span className="min-w-0">
        <span className="block truncate font-display text-[19px] font-bold leading-tight text-white">{gymName}</span>
        <span className="block text-[13px] text-white/75">Gym Manager</span>
      </span>
    </Link>
  );

  return (
    <div className="lg:flex">
      {/* Computer: sidebar */}
      <aside className="no-print sticky top-0 hidden h-[100dvh] w-60 shrink-0 flex-col gym-lines bg-accent lg:flex">
        <div className="flex h-20 items-center px-6">{logo}</div>
        <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 pb-4">
          <Link
            href="/members/new"
            className="mb-3 flex h-10 items-center justify-center gap-2 rounded-full bg-plate-yellow text-[15px] font-semibold text-navy hover:bg-[#F5B400]"
          >
            <UserPlus size={16} /> New admission
          </Link>
          {NAV.map((n) => {
            const on = isOn(pathname, n.href, n.exact);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`flex h-10 items-center gap-2.5 rounded-xl px-3 text-[15px] transition-colors ${
                  on ? "bg-white font-semibold text-accent" : "font-medium text-white/80 hover:bg-accent-dim/60 hover:text-white"
                }`}
              >
                <n.icon size={19} />
                <span className="flex-1">{n.label}</span>
                {n.badge && reminders > 0 && <span className="min-w-5 rounded-full bg-plate-red px-1.5 py-1 text-center text-[12px] font-bold leading-none text-white">{reminders}</span>}
              </Link>
            );
          })}
          <form action={logoutAction} className="mt-auto pt-3">
            <button className="flex h-10 w-full items-center gap-2.5 rounded-xl px-3 text-[15px] text-white/80 hover:bg-accent-dim/60 hover:text-white">
              <LogOut size={19} /> Sign out
            </button>
          </form>
        </nav>
      </aside>

      {/* Phone: top bar */}
      <header className="no-print sticky top-0 z-30 flex h-[52px] items-center justify-between gap-3 gym-lines bg-accent px-4 lg:hidden">
        <Link href="/" className="min-w-0 truncate font-display text-[17px] font-semibold text-white" aria-label={`${gymName}, home`}>
          {gymName}
        </Link>
        {/* Hidden on the admission page itself, where it would lead nowhere. */}
        {pathname !== "/members/new" && (
          <Link href="/members/new" className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-plate-yellow pl-2.5 pr-3 text-[13px] font-semibold text-navy">
            <Plus size={15} strokeWidth={2.4} /> Admission
          </Link>
        )}
      </header>

      <div className="min-w-0 flex-1">
        {adminView && (
          <form action={closeGymAction} className="no-print flex items-center justify-between gap-3 bg-navy px-4 py-2 text-[14px] text-white sm:px-8">
            <span className="min-w-0 truncate">Super admin view of {gymName}</span>
            <button className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-white/40 px-3 text-[14px] font-semibold hover:border-white">
              <ArrowLeft size={16} /> All gyms
            </button>
          </form>
        )}
        {notice && <p className="no-print bg-[#FDF3D3] px-4 py-3 text-[14px] text-[#5E3E00] sm:px-8">{notice}</p>}
        <main className="max-w-[1240px] px-4 pb-28 pt-5 sm:px-8 sm:pt-8 lg:pb-10">{children}</main>
      </div>

      {/* Phone: bottom tabs */}
      <nav className="no-print pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white lg:hidden" aria-label="Main">
        <div className="grid grid-cols-5">
          {NAV.slice(0, TABS_ON_PHONE).map((n) => {
            const on = isOn(pathname, n.href, n.exact);
            return (
              <Link key={n.href} href={n.href} className={`relative flex h-16 flex-col items-center justify-center gap-0.5 text-[12px] ${on ? "font-semibold text-navy" : "font-medium text-slate-600"}`}>
                <span className={`flex h-7 w-[52px] items-center justify-center rounded-full ${on ? "bg-plate-yellow text-navy" : ""}`}>
                  <n.icon size={21} />
                </span>
                {n.label}
                {n.badge && reminders > 0 && (
                  <span className="absolute right-[calc(50%-20px)] top-1 min-w-[18px] rounded-full bg-plate-red px-1 py-[3px] text-center text-[11px] font-bold leading-none text-white">{reminders}</span>
                )}
              </Link>
            );
          })}
          <button type="button" onClick={() => setMore(true)} className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[12px] ${inMore ? "font-semibold text-navy" : "font-medium text-slate-600"}`}>
            <span className={`flex h-7 w-[52px] items-center justify-center rounded-full ${inMore ? "bg-plate-yellow" : ""}`}>
              <MoreHorizontal size={21} />
            </span>
            More
          </button>
        </div>
      </nav>
      {more && (
        <div className="fixed inset-0 z-50 flex items-end bg-navy/40 lg:hidden" onClick={() => setMore(false)}>
          <div className="pb-safe w-full rounded-t-[24px] bg-white p-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between px-2">
              <span className="font-display text-[18px] font-bold text-navy">More</span>
              <button type="button" aria-label="Close" onClick={() => setMore(false)} className="flex size-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100">
                <X size={18} />
              </button>
            </div>
            {NAV.slice(TABS_ON_PHONE).map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setMore(false)} className="flex h-12 items-center gap-3 rounded-xl px-3 text-[16px] font-medium text-slate-700 hover:bg-slate-50">
                <n.icon size={19} /> {n.label}
              </Link>
            ))}
            <form action={logoutAction}>
              <button className="flex h-12 w-full items-center gap-3 rounded-xl px-3 text-[16px] font-medium text-slate-700 hover:bg-slate-50">
                <LogOut size={19} /> Sign out
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
