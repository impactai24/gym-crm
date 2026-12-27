"use client";

import { Problem, useRun } from "@/components/dialog";
import { setAttendanceAction } from "@/lib/actions";
import { CARD, SECTION } from "@/lib/look";

/** The gym's own choice: mark attendance or not. Saves as soon as it is pressed. */
export default function AttendanceSwitch({ on }: { on: boolean }) {
  const { run, busy, error } = useRun();
  return (
    <section className={`${CARD} mb-4 p-4 sm:p-6`}>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className={SECTION} id="attendance-switch">
            Attendance
          </p>
          <p className="mt-1 text-[14px] text-slate-600">
            {on ? "On. Mark members in when they come, and see who has stopped coming." : "Off. Turn it on only if you want to mark who comes each day."}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="attendance-switch"
          disabled={busy}
          onClick={() => run(() => setAttendanceAction(!on))}
          className={`relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-60 ${on ? "bg-slate-900" : "bg-slate-300"}`}
        >
          <span className={`absolute left-1 top-1 size-6 rounded-full bg-white transition-transform ${on ? "translate-x-6" : ""}`} />
        </button>
      </div>
      <p className="mt-2 text-[13px] text-slate-600">Turning it off hides it everywhere. Days already marked are kept.</p>
      <Problem message={error} />
    </section>
  );
}
