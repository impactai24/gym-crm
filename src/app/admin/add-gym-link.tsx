"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "@/components/icons";

/** The header's Add gym button; hidden on the add-gym page itself, where it would lead nowhere. */
export function AddGymLink() {
  if (usePathname() === "/admin/gyms/new") return null;
  return (
    <Link href="/admin/gyms/new" className="flex h-8 items-center gap-1 rounded-full bg-plate-yellow pl-2.5 pr-3 text-[13px] font-semibold text-navy hover:bg-[#F5B400]">
      <Plus size={15} /> Add gym
    </Link>
  );
}
