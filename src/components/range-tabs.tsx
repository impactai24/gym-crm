import Link from "next/link";
import { monthStart } from "@/lib/dates";
import { FIELD, SMALL_PRIMARY, TABS, tab } from "@/lib/look";
import { RANGES, type Range } from "@/lib/ranges";

/** Picks the period on Payments, Expenses and Reports. */
export function RangeTabs({ path, r, today }: { path: string; r: Range; today: string }) {
  const box = `${FIELD} h-10 min-h-10 min-w-0 px-2 py-1 lg:w-auto lg:px-3.5`;
  return (
    <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      <div className={`${TABS} !mb-0`}>
        {[...RANGES, { key: "custom", label: "Pick dates" }].map((x) => (
          <Link
            key={x.key}
            href={x.key === "custom" ? `${path}?range=custom&from=${r.key === "all" ? monthStart(today) : r.from}&to=${r.key === "all" ? today : r.to}` : `${path}?range=${x.key}`}
            className={tab(r.key === x.key)}
          >
            {x.label}
          </Link>
        ))}
      </div>
      {/* The date boxes only show after "Pick dates", so the totals stay near the top. */}
      {r.key === "custom" && (
        <form action={path} key={`${r.from}${r.to}`} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 lg:flex">
          <input type="hidden" name="range" value="custom" />
          <input type="date" name="from" defaultValue={r.from} required className={box} aria-label="From" />
          <span className="text-center text-slate-500">to</span>
          <input type="date" name="to" defaultValue={r.to} required className={box} aria-label="To" />
          <button className={`${SMALL_PRIMARY} col-span-3 h-10 lg:col-span-1`}>Show</button>
        </form>
      )}
    </div>
  );
}
