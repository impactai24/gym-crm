import Link from "next/link";
import { Scene } from "@/components/art";
import { PRIMARY } from "@/lib/look";

export default function NotFound() {
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center px-4 text-center">
      <Scene name="lost" className="w-56" />
      <h1 className="mt-6 font-display text-[28px] font-semibold leading-tight text-ink">Page not found</h1>
      <p className="mt-1 max-w-sm text-slate-600">This page or member does not exist. It may have been deleted.</p>
      <Link href="/" className={`${PRIMARY} mt-6`}>
        Go to Home
      </Link>
    </div>
  );
}
