import { addDays, monthStart } from "@/lib/dates";

const MONTH = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });

/** One month with the days a member came filled in. Weeks start on Monday. */
export function VisitCalendar({ month, days, today }: { month: string; days: Set<string>; today: string }) {
  const first = monthStart(month);
  const lead = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  const list: string[] = [];
  for (let d = first; d.slice(0, 7) === first.slice(0, 7); d = addDays(d, 1)) list.push(d);
  const came = list.filter((d) => days.has(d)).length;
  return (
    <div>
      <p className="flex items-baseline justify-between text-[14px]">
        <span className="font-semibold text-navy">{MONTH.format(new Date(`${first}T00:00:00Z`))}</span>
        <span className="text-slate-600">
          came {came} day{came === 1 ? "" : "s"}
        </span>
      </p>
      <div className="mt-2 grid max-w-[336px] grid-cols-7 gap-1 text-center text-[13px]">
        {["M", "T", "W", "T", "F", "S", "S"].map((w, i) => (
          <span key={i} className="text-slate-500" aria-hidden="true">
            {w}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`x${i}`} />
        ))}
        {list.map((d) => {
          const on = days.has(d);
          return (
            <span
              key={d}
              className={`flex aspect-square items-center justify-center rounded-full ${on ? "bg-slate-900 font-semibold text-white" : d > today ? "text-slate-400" : "text-slate-600"} ${d === today && !on ? "border border-navy" : ""}`}
            >
              {Number(d.slice(8))}
              {on && <span className="sr-only"> came</span>}
            </span>
          );
        })}
      </div>
    </div>
  );
}
