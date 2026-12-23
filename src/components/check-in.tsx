"use client";

import { useState } from "react";
import { CheckCircle2 } from "@/components/icons";
import { markVisitAction } from "@/lib/actions";
import { useRun } from "./dialog";

/** Marks a member as come. It changes at once; pressing again takes the mark back. */
export function CheckInButton({ memberId, name, day, came, time, big }: { memberId: string; name: string; day: string; came: boolean; time?: string | null; big?: boolean }) {
  const { run, busy, error } = useRun();
  // What was just pressed, shown until the server's own answer arrives.
  const [pressed, setPressed] = useState<boolean | null>(null);
  const on = pressed ?? came;
  return (
    <span className={`flex shrink-0 flex-col items-end gap-1 ${big ? "flex-1 sm:flex-none" : ""}`}>
      <button
        type="button"
        disabled={busy}
        aria-pressed={on}
        aria-label={`${name}: ${on ? "came, press to take back" : "mark in"}`}
        onClick={async () => {
          setPressed(!on);
          if (!(await run(() => markVisitAction(memberId, day, !on)))) setPressed(null);
        }}
        className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-semibold transition-colors ${big ? "h-10 w-full px-4 text-[14px] sm:w-auto" : "h-10 min-w-[104px] px-3.5 text-[14px]"} ${
          on ? "bg-good text-white" : "bg-plate-yellow text-navy hover:bg-[#F5B400]"
        }`}
      >
        {on && <CheckCircle2 size={16} />}
        {on ? (time ? time.toLowerCase() : big ? "Came today" : "Came") : big ? "Mark in today" : "Mark in"}
      </button>
      {error && (
        <span role="alert" className="max-w-[180px] text-right text-[12px] text-rose-700">
          {error}
        </span>
      )}
    </span>
  );
}
