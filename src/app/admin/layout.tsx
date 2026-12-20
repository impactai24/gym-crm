import Link from "next/link";
import { LogOut, ShieldCheck } from "lucide-react";
import { logoutAction } from "@/lib/actions";
import { requireSuper } from "@/lib/auth";
import { AddGymLink } from "./add-gym-link";

export const dynamic = "force-dynamic";
export const metadata = { title: { default: "Super admin", template: "%s · Super admin" } };

/** The super admin's own area: the list of gyms. Phone first: one sticky bar, no sidebar. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireSuper();
  return (
    <div className="min-h-[100dvh]">
      <header className="sticky top-0 z-30 border-b border-navy/[0.06] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-8">
          <Link href="/admin" className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-navy text-white">
              <ShieldCheck size={19} />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-[15px] font-bold leading-tight tracking-tight text-ink">Gym Manager</span>
              <span className="block text-[11px] font-medium text-slate-500">Super admin</span>
            </span>
          </Link>
          <div className="flex items-center gap-1.5">
<AddGymLink />
            <form action={logoutAction}>
              <button aria-label="Sign out" title="Sign out" className="flex size-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-navy">
                <LogOut size={18} />
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-5 sm:px-8 sm:pt-8">{children}</main>
    </div>
  );
}
