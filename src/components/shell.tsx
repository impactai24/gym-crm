"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ArrowLeft, BellRing, IndianRupee, LayoutDashboard, LogOut, MoreHorizontal, Settings, ShieldCheck, Tags, UserPlus, Users, X } from "lucide-react";
import { logoutAction } from "@/lib/actions";
import { closeGymAction } from "@/lib/admin-actions";

const NAV = [
  { href: "/", label: "Home", icon: LayoutDashboard, exact: true },
  { href: "/members", label: "Members", icon: Users },
  { href: "/reminders", label: "Reminders", icon: BellRing, badge: true },
  { href: "/payments", label: "Payments", icon: IndianRupee },
  { href: "/plans", label: "Plans", icon: Tags },
  { href: "/settings", label: "Settings", icon: Settings },
];

function isOn(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  if (href === "/members") return pathname.startsWith("/members") && pathname !== "/members/new";
  return pathname.startsWith(href);
}

export default function Shell({
  children,
  gymName,
  reminders,
  adminView,
  notice,
}: {
  children: ReactNode;
  gymName: string;
  reminders: number;
  /** The super admin has opened this gym: show a bar to go back to the gym list. */
  adminView?: boolean;
  /** A note for the gym, e.g. the software subscription is ending. */
  notice?: string | null;
}) {
  const pathname = usePathname() ?? "/";
  const [more, setMore] = useState(false);

  const logo = (
    <Link href="/" className="flex min-w-0 items-center" aria-label="Home">
      <span className="min-w-0">
        <span className="block truncate font-display text-[15px] font-bold leading-tight tracking-tight text-ink">{gymName}</span>
        <span className="block text-[11px] font-medium text-slate-500">Gym Manager</span>
      </span>
    </Link>
  );

  return (
    <div className="lg:flex">
      {/* Computer: sidebar */}
      <aside className="no-print sticky top-0 hidden h-[100dvh] w-60 shrink-0 flex-col border-r border-navy/[0.06] bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-navy/[0.06] px-5">{logo}</div>
        <nav className="flex flex-1 flex-col gap-0.5 px-3 py-3">
          <Link
            href="/members/new"
            className="mb-3 flex h-10 items-center justify-center gap-2 rounded-xl bg-brand-orange text-[13px] font-semibold text-white shadow-[0_8px_18px_-10px_rgba(234,88,12,0.9)] hover:bg-brand-orangedark"
          >
            <UserPlus size={16} /> New admission
          </Link>
          {NAV.map((n) => {
            const on = isOn(pathname, n.href, n.exact);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`flex h-10 items-center gap-2.5 rounded-[10px] px-3 text-[13px] font-medium transition-colors ${
                  on ? "bg-accent/10 font-semibold text-accent-dim" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <n.icon size={17} strokeWidth={1.8} />
                <span className="flex-1">{n.label}</span>
                {n.badge && reminders > 0 && <span className="rounded-full bg-brand-orange px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">{reminders}</span>}
              </Link>
            );
          })}
          <form action={logoutAction} className="mt-auto border-t border-slate-100 pt-3">
            <button className="flex h-10 w-full items-center gap-2.5 rounded-[10px] px-3 text-[13px] text-slate-500 hover:bg-slate-100 hover:text-slate-900">
              <LogOut size={16} strokeWidth={1.8} /> Sign out
            </button>
          </form>
        </nav>
      </aside>

      {/* Phone: top bar */}
      <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-navy/[0.06] bg-white/95 px-4 backdrop-blur lg:hidden">
        {logo}
        <Link href="/members/new" className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-brand-orange px-3 text-xs font-semibold text-white">
          <UserPlus size={15} /> Admission
        </Link>
      </header>

      <main className="min-w-0 flex-1 px-4 pb-28 pt-4 sm:px-8 sm:pt-8 lg:pb-10">
        <div className="mx-auto max-w-6xl">
          {adminView && (
            <form action={closeGymAction} className="no-print mb-4 flex items-center justify-between gap-3 rounded-2xl bg-navy px-4 py-2.5 text-[13px] text-white">
              <span className="flex min-w-0 items-center gap-2">
                <ShieldCheck size={16} className="shrink-0 text-sky-300" />
                <span className="truncate">Super admin view of {gymName}</span>
              </span>
              <button className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-white/15 px-3 text-xs font-semibold hover:bg-white/25">
                <ArrowLeft size={14} /> All gyms
              </button>
            </form>
          )}
          {notice && <p className="no-print mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-[13px] text-amber-900 ring-1 ring-amber-200">{notice}</p>}
          {children}
        </div>
      </main>

      {/* Phone: bottom tabs */}
      <nav className="no-print pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-navy/[0.06] bg-white/95 backdrop-blur lg:hidden" aria-label="Main">
        <div className="grid grid-cols-5">
          {NAV.slice(0, 4).map((n) => {
            const on = isOn(pathname, n.href, n.exact);
            return (
              <Link key={n.href} href={n.href} className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${on ? "text-accent-dim" : "text-slate-500"}`}>
                <n.icon size={20} strokeWidth={on ? 2.2 : 1.8} />
                {n.label}
                {n.badge && reminders > 0 && (
                  <span className="absolute right-[calc(50%-20px)] top-2 rounded-full bg-brand-orange px-1.5 py-0.5 text-[9px] font-bold leading-none text-white">{reminders}</span>
                )}
              </Link>
            );
          })}
          <button type="button" onClick={() => setMore(true)} className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${["/plans", "/settings"].some((p) => pathname.startsWith(p)) ? "text-accent-dim" : "text-slate-500"}`}>
            <MoreHorizontal size={20} strokeWidth={1.8} />
            More
          </button>
        </div>
      </nav>
      {more && (
        <div className="fixed inset-0 z-50 flex items-end bg-navy/40 lg:hidden" onClick={() => setMore(false)}>
          <div className="pb-safe w-full rounded-t-[28px] bg-white p-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between px-2">
              <span className="font-display text-lg font-bold text-navy">More</span>
              <button type="button" aria-label="Close" onClick={() => setMore(false)} className="flex size-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100">
                <X size={18} />
              </button>
            </div>
            {NAV.slice(4).map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setMore(false)} className="flex h-12 items-center gap-3 rounded-xl px-3 text-[15px] font-medium text-slate-700 hover:bg-slate-50">
                <n.icon size={19} strokeWidth={1.8} /> {n.label}
              </Link>
            ))}
            <form action={logoutAction}>
              <button className="flex h-12 w-full items-center gap-3 rounded-xl px-3 text-[15px] font-medium text-slate-500 hover:bg-slate-50">
                <LogOut size={19} strokeWidth={1.8} /> Sign out
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
