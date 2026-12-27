"use client";

import { useState } from "react";
import { CalendarPlus, Play } from "@/components/icons";
import { addDaysToAllAction, changeDaysAction, pausePlanAction, resumePlanAction, switchPlanAction } from "@/lib/actions";
import { addDays, diffDays, fmtDate, planEnd } from "@/lib/dates";
import { FIELD, HINT, LABEL, PRIMARY, SECONDARY, choice } from "@/lib/look";
import { inr, toRupees } from "@/lib/money";
import type { Plan, PlanChange } from "@/lib/types";
import { Dialog, DialogButtons, Problem, useRun } from "./dialog";
import { InfoTip } from "@/components/info-tip";

/* Making a running plan longer or shorter, pausing it, or moving to another plan. */

export interface ChangeTarget {
  id: string;
  plan_id: string | null;
  plan_name: string;
  start_date: string;
  end_date: string;
  admission_fee: number;
  paid: number;
  /** Days already added, cut or paused on this plan. */
  moved: number;
  /** Free days typed in by hand, usually when it was sold. */
  extra: number;
}

const MODES = [
  { key: "add", label: "Add days" },
  { key: "cut", label: "Cut days" },
  { key: "pause", label: "Pause" },
  { key: "switch", label: "Other plan" },
] as const;
type Mode = (typeof MODES)[number]["key"];

export function ChangePlanButton({ target, plans, today, pause }: { target: ChangeTarget; plans: Plan[]; today: string; pause: PlanChange | null }) {
  const [open, setOpen] = useState(false);
  const { run, busy, error } = useRun();
  return (
    <>
      <button type="button" className={SECONDARY} onClick={() => setOpen(true)}>
        <CalendarPlus size={16} /> Change plan
      </button>
      {pause && (
        <button type="button" disabled={busy} className={SECONDARY} onClick={() => run(() => resumePlanAction(pause.id))}>
          <Play size={15} /> End pause
        </button>
      )}
      {error && <Problem message={error} />}
      {open && <ChangePlanDialog target={target} plans={plans} today={today} onClose={() => setOpen(false)} />}
    </>
  );
}

function ChangePlanDialog({ target: t, plans, today, onClose }: { target: ChangeTarget; plans: Plan[]; today: string; onClose: () => void }) {
  const [mode, setMode] = useState<Mode>("add");
  const [days, setDays] = useState("7");
  const first = t.start_date > today ? t.start_date : t.end_date < today ? t.end_date : today;
  const [from, setFrom] = useState(first);
  const [to, setTo] = useState(addDays(first, 6));
  const others = plans.filter((p) => p.active && p.id !== t.plan_id);
  const [planId, setPlanId] = useState(others[0]?.id ?? "");
  const plan = others.find((p) => p.id === planId);
  const [price, setPrice] = useState(String(others[0]?.price ?? ""));
  const [note, setNote] = useState("");
  const [keepExtra, setKeepExtra] = useState(true);
  const { run, busy, error, setError } = useRun();

  const n = Number(days) || 0;
  const pauseDays = diffDays(from, to) + 1;
  const newEnd =
    mode === "add" ? addDays(t.end_date, n) : mode === "cut" ? addDays(t.end_date, -n) : mode === "pause" ? addDays(t.end_date, Math.max(0, pauseDays)) : plan ? addDays(planEnd(t.start_date, plan.duration_value, plan.duration_unit), t.moved + (keepExtra ? t.extra : 0)) : t.end_date;
  const total = (toRupees(price) || 0) + t.admission_fee;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await run(() =>
      mode === "pause" ? pausePlanAction(t.id, from, to, note) : mode === "switch" ? switchPlanAction(t.id, planId, price, note, keepExtra) : changeDaysAction(t.id, mode === "cut" ? -n : n, note),
    );
    if (ok) onClose();
  }

  return (
    <Dialog
      title="Change plan"
      sub={`${t.plan_name}, ${fmtDate(t.start_date)} to ${fmtDate(t.end_date)}`}
      onClose={onClose}
      onSubmit={submit}
      footer={<DialogButtons onClose={onClose} busy={busy} disabled={mode === "switch" && !plan} label={{ add: "Add days", cut: "Cut days", pause: "Pause plan", switch: "Move to this plan" }[mode]} />}
    >
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {MODES.map((m) => (
          <button key={m.key} type="button" aria-pressed={mode === m.key} onClick={() => (setMode(m.key), setError(""))} className={`${choice(mode === m.key)} h-10`}>
            {m.label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {(mode === "add" || mode === "cut") && (
          <>
            <label htmlFor="c-days" className={LABEL}>
              {mode === "add" ? "Days to add" : "Days to cut"}
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              <input id="c-days" inputMode="numeric" className={`${FIELD} !w-20 text-center`} value={days} onChange={(e) => setDays(e.target.value.replace(/[^\d]/g, "").slice(0, 3))} />
              {[1, 3, 7, 15, 30].map((d) => (
                <button key={d} type="button" aria-pressed={n === d} onClick={() => setDays(String(d))} className={`${choice(n === d)} h-9 min-w-11 px-3`}>
                  {d}
                </button>
              ))}
            </div>
          </>
        )}
        {mode === "pause" && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="c-from" className={LABEL}>
                  Pause from
                </label>
                <input id="c-from" type="date" className={FIELD} value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} />
              </div>
              <div>
                <div className="flex items-center gap-1"><label htmlFor="c-to" className={LABEL}>
                  Pause till
                </label><InfoTip about="Pause till" className="mb-1.5">For travel or illness. The paused days are added at the end of the plan. You can end the pause early.</InfoTip></div>
                <input id="c-to" type="date" className={FIELD} value={to} onChange={(e) => e.target.value && setTo(e.target.value)} />
              </div>
            </div>
          </>
        )}
        {mode === "switch" &&
          (others.length === 0 ? (
            <p className="text-[15px] text-slate-600">There is no other plan on sale. Add one on the Plans page.</p>
          ) : (
            <>
              <span className={LABEL}>Move to</span>
              <div className="flex flex-wrap gap-1.5">
                {others.map((p) => (
                  <button key={p.id} type="button" aria-pressed={planId === p.id} onClick={() => (setPlanId(p.id), setPrice(String(p.price)))} className={`${choice(planId === p.id)} h-10 px-3.5`}>
                    {p.name}, {inr(p.price)}
                  </button>
                ))}
              </div>
              <label htmlFor="c-price" className={`${LABEL} mt-4`}>
                Price for the whole plan (₹)
              </label>
              <input id="c-price" inputMode="numeric" className={FIELD} value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ""))} />
              <p className={HINT}>
                Already paid {inr(t.paid)}. {total > t.paid ? `${inr(total - t.paid)} will show as due.` : total < t.paid ? `That is more than the new total of ${inr(total)}, so raise the price or delete the payment first.` : "Nothing more to pay."}
              </p>
              {t.extra > 0 && (
                <label className="mt-3 flex items-center gap-2 text-[15px] text-navy">
                  <input type="checkbox" checked={keepExtra} onChange={(e) => setKeepExtra(e.target.checked)} className="size-4 accent-ink" /> Keep the {t.extra} extra day{t.extra === 1 ? "" : "s"} given on this plan
                </label>
              )}
            </>
          ))}
      </div>

      <label htmlFor="c-note" className={`${LABEL} mt-4`}>
        Reason <span className="font-normal text-slate-500">(optional)</span>
      </label>
      <input id="c-note" className={FIELD} value={note} onChange={(e) => setNote(e.target.value)} />

      <div className="mt-5 rounded-2xl bg-paper px-4 py-3 text-[15px] text-slate-700">
        Valid till <span className="text-slate-500 line-through">{fmtDate(t.end_date)}</span> <b className="text-navy">{fmtDate(newEnd)}</b>
      </div>
      <Problem message={error} />
    </Dialog>
  );
}

/** The gym was shut for some days: every running plan gets them back. */
export function AddDaysToAll({ running }: { running: number }) {
  const [batch, setBatch] = useState<string | null>(null);
  const [days, setDays] = useState("1");
  const [note, setNote] = useState("Gym closed");
  const [done, setDone] = useState<number | null>(null);
  const { run, busy, error } = useRun();
  const close = () => (setBatch(null), setDone(null));
  const n = Number(days) || 0;
  return (
    <>
      <button type="button" className={SECONDARY} disabled={running === 0} onClick={() => setBatch(`${Date.now()}-${Math.random().toString(36).slice(2)}`)}>
        <CalendarPlus size={16} /> Add days to everyone
      </button>
      {batch && (
        <Dialog
          title={done === null ? "Add days to everyone" : "Days added"}
          sub={done === null ? "For days the gym was closed (festival, repair)." : undefined}
          onClose={close}
          onSubmit={async (e) => {
            e.preventDefault();
            if (done !== null) return close();
            const res = await run(() => addDaysToAllAction(n, note, batch));
            if (res) setDone(res.count);
          }}
          footer={
            done === null ? (
              <DialogButtons onClose={close} busy={busy} disabled={n < 1} label={`Add ${n || ""} day${n === 1 ? "" : "s"} to ${running} member${running === 1 ? "" : "s"}`} />
            ) : (
              <button type="submit" className={PRIMARY}>
                Done
              </button>
            )
          }
        >
          {done === null ? (
            <>
              <label htmlFor="b-days" className={LABEL}>
                Days
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                <input id="b-days" inputMode="numeric" className={`${FIELD} !w-20 text-center`} value={days} onChange={(e) => setDays(e.target.value.replace(/[^\d]/g, "").slice(0, 2))} />
                {[1, 2, 3, 7].map((d) => (
                  <button key={d} type="button" aria-pressed={n === d} onClick={() => setDays(String(d))} className={`${choice(n === d)} h-9 min-w-11 px-3`}>
                    {d}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1"><label htmlFor="b-note" className={`${LABEL} mt-4`}>
                Reason
              </label><InfoTip about="Reason" className="mb-1.5">Noted on each member&apos;s plan. The days go to everyone whose plan is running today.</InfoTip></div>
              <input id="b-note" className={FIELD} value={note} onChange={(e) => setNote(e.target.value)} />
              <Problem message={error} />
            </>
          ) : (
            <p className="text-[16px] text-slate-700">
              {done} member{done === 1 ? "" : "s"} got {n} extra day{n === 1 ? "" : "s"}.
            </p>
          )}
        </Dialog>
      )}
    </>
  );
}
