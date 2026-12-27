"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "@/components/icons";
import { SMALL_PRIMARY } from "@/lib/look";

/** The header's Add gym button; hidden on the add-gym page itself, where it would lead nowhere. */
export function AddGymLink() {
  if (usePathname() === "/admin/gyms/new") return null;
  return (
    <Link href="/admin/gyms/new" className={SMALL_PRIMARY}>
      <Plus size={15} /> Add gym
    </Link>
  );
}
