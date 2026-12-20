"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";

/** The header's Add gym button; hidden on the add-gym page itself, where it would lead nowhere. */
export function AddGymLink() {
  if (usePathname() === "/admin/gyms/new") return null;
  return (
    <Link href="/admin/gyms/new" className="flex h-10 items-center gap-1.5 rounded-xl bg-brand-orange px-3.5 text-[13px] font-semibold text-white shadow-[0_8px_18px_-10px_rgba(234,88,12,0.9)] hover:bg-brand-orangedark">
      <Plus size={16} /> Add gym
    </Link>
  );
}
