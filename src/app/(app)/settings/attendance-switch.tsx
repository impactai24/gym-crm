"use client";

import { Problem, useRun } from "@/components/dialog";
import { setAttendanceAction } from "@/lib/actions";
import { CARD, SECTION } from "@/lib/look";
import { InfoTip } from "@/components/info-tip";

/** The gym's own choice: mark attendance or not. Saves as soon as it is pressed. */
export default function AttendanceSwitch({ on }: { on: boolean }) {
  const { run, busy, error } = useRun();
  return (
    <section className={`${CARD} mb-4 p-4 sm:p-6`}>
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-1.5">
          <p className={SECTION} id="attendance-switch">
            Attendance
          </p>
          <InfoTip about="Attendance">Turn it on to mark members in when they come and see who has stopped coming. Turning it off hides it everywhere; days already marked are kept.</InfoTip>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="attendance-switch"
          disabled={busy}
          onClick={() => run(() => setAttendanceAction(!on))}
          className={`relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-60 ${on ? "bg-ink" : "bg-slate-300"}`}
        >
          <span className={`absolute left-1 top-1 size-6 rounded-full bg-card transition-transform ${on ? "translate-x-6" : ""}`} />
        </button>
      </div>
      <Problem message={error} />
    </section>
  );
}
