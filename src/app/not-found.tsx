import Link from "next/link";
import { PRIMARY } from "@/lib/look";

export default function NotFound() {
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center px-4 text-center">
      <p className="font-display text-6xl font-bold tracking-tight text-slate-300">404</p>
      <p className="mt-2 text-slate-600">This page or member does not exist (it may have been deleted).</p>
      <Link href="/" className={`${PRIMARY} mt-6`}>
        Go to Home
      </Link>
    </div>
  );
}
