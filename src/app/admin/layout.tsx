import Link from "next/link";
import { LogOut } from "@/components/icons";
import { logoutAction } from "@/lib/actions";
import { requireSuper } from "@/lib/auth";
import { AddGymLink } from "./add-gym-link";

export const dynamic = "force-dynamic";
export const metadata = { title: { default: "Super admin", template: "%s | Super admin" } };

/** The super admin's own area: the list of gyms. Phone first: one sticky bar, no sidebar. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireSuper();
  return (
    <div className="min-h-[100dvh]">
      <header className="sticky top-0 z-30 gym-lines bg-accent">
        <div className="mx-auto flex h-[52px] max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-8">
          <Link href="/admin" className="flex min-w-0 items-center gap-2.5">
            <span className="min-w-0">
              <span className="block truncate font-display text-[17px] font-semibold leading-tight text-white">Gym Manager</span>
              <span className="block text-[12px] leading-tight text-white/75">Super admin</span>
            </span>
          </Link>
          <div className="flex items-center gap-1.5">
            <AddGymLink />
            <form action={logoutAction}>
              <button aria-label="Sign out" title="Sign out" className="flex size-10 items-center justify-center rounded-xl text-white/85 hover:bg-accent-dim hover:text-white">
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
