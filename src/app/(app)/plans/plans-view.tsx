"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "@/components/icons";
import { deletePlanAction, savePlanAction, type PlanInput } from "@/lib/actions";
import { CARD, CTA, FIELD, HINT, LABEL, PRIMARY, SMALL, choice } from "@/lib/look";
import { inr } from "@/lib/money";
import type { Plan } from "@/lib/types";
import { AddDaysToAll } from "@/components/change-plan";
import { PlanPlate } from "@/components/art";
import { ConfirmButton, Dialog, DialogButtons, Problem, useRun } from "@/components/dialog";
import { OwnerOnly } from "@/components/owner-only";
import { Empty, Status } from "@/components/ui";

const SUGGESTED: PlanInput[] = [
  { name: "1 Month", duration_value: 1, duration_unit: "month", price: 600, active: true },
  { name: "3 Months", duration_value: 3, duration_unit: "month", price: 1600, active: true },
  { name: "6 Months", duration_value: 6, duration_unit: "month", price: 3000, active: true },
  { name: "12 Months", duration_value: 12, duration_unit: "month", price: 5500, active: true },
];

export default function PlansView({ plans, usage, running }: { plans: Plan[]; usage: Record<string, { sold: number; current: number }>; running: number }) {
  const [editing, setEditing] = useState<Plan | "new" | null>(null);
  const { run, busy, error } = useRun();

  return (
    <>
      <OwnerOnly>
        <div className="mb-4 flex justify-end">
          <button type="button" className={CTA} onClick={() => setEditing("new")}>
            <Plus size={16} /> Add plan
          </button>
        </div>
      </OwnerOnly>

      {plans.length === 0 ? (
        <section className={CARD}>
          <Empty
            art="plans"
            title="No plans yet"
            sub="Add the plans you sell, or start with these common ones and change the prices."
            action={
              <OwnerOnly>
                <button
                  type="button"
                  disabled={busy}
                  className={PRIMARY}
                  onClick={async () => {
                    for (const p of SUGGESTED) if (!(await run(() => savePlanAction(null, p)))) break;
                  }}
                >
                  {busy ? "Adding…" : "Add 1, 3, 6 and 12 month plans"}
                </button>
              </OwnerOnly>
            }
          />
        </section>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {plans.map((p) => {
            const u = usage[p.id] ?? { sold: 0, current: 0 };
            return (
              <section key={p.id} className={`${CARD} flex flex-col p-4 sm:p-5`}>
                <div className="flex flex-1 items-center gap-4">
                  <PlanPlate value={p.duration_value} unit={p.duration_unit} off={!p.active} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="truncate font-display text-[18px] font-semibold leading-tight text-navy">{p.name}</h2>
                      <Status tone={p.active ? "good" : "plain"}>{p.active ? "On sale" : "Off"}</Status>
                    </div>
                    <p className={`font-display text-[26px] font-semibold leading-tight ${p.active ? "text-ink" : "text-slate-500"}`}>{inr(p.price)}</p>
                    {p.duration_unit === "month" && p.duration_value > 1 && <p className="text-[15px] text-slate-600">{inr(Math.round(p.price / p.duration_value))} a month</p>}
                    <p className="text-[15px] text-slate-600">
                      {u.current} active, sold {u.sold} time{u.sold === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>
                <OwnerOnly>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" className={SMALL} onClick={() => setEditing(p)}>
                      <Pencil size={13} /> Edit
                    </button>
                    <button type="button" className={SMALL} onClick={() => run(() => savePlanAction(p.id, { ...p, active: !p.active }))}>
                      {p.active ? "Turn off" : "Turn on"}
                    </button>
                    {u.sold === 0 && (
                      <ConfirmButton className={`${SMALL} text-rose-700`} label={<Trash2 size={13} aria-label="Delete plan" />} question="Delete this plan?" onConfirm={() => run(() => deletePlanAction(p.id)).then(() => undefined)} />
                    )}
                  </div>
                </OwnerOnly>
              </section>
            );
          })}
        </div>
      )}
      <Problem message={error} />
      {running > 0 && (
        <div className={`${CARD} mt-4 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5`}>
          <div>
            <h2 className="font-display text-[18px] font-semibold leading-tight text-navy">Was the gym closed?</h2>
            <p className="mt-0.5 text-[15px] text-slate-600">Give every member with a running plan the lost days back.</p>
          </div>
          <AddDaysToAll running={running} />
        </div>
      )}
      <p className={`${HINT} mt-4`}>Changing a price only affects new admissions and renewals; old receipts keep the price that was charged. A plan that members have used cannot be deleted, only turned off.</p>

      {editing && <PlanDialog plan={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function PlanDialog({ plan, onClose }: { plan: Plan | null; onClose: () => void }) {
  const [v, setV] = useState<PlanInput>(
    plan
      ? { name: plan.name, duration_value: String(plan.duration_value), duration_unit: plan.duration_unit, price: String(plan.price), active: plan.active }
      : { name: "", duration_value: "1", duration_unit: "month", price: "", active: true },
  );
  const { run, busy, error } = useRun();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (await run(() => savePlanAction(plan?.id ?? null, v))) onClose();
  }
  return (
    <Dialog title={plan ? "Edit plan" : "Add plan"} onClose={onClose} onSubmit={submit} footer={<DialogButtons onClose={onClose} busy={busy} label="Save plan" />}>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <label htmlFor="p-name" className={LABEL}>
            Plan name
          </label>
          <input id="p-name" className={FIELD} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} placeholder="e.g. 1 Month, Quarterly, 15 Days Trial" />
        </div>
        <div>
          <label htmlFor="p-len" className={LABEL}>
            Length
          </label>
          <input id="p-len" inputMode="numeric" className={FIELD} value={String(v.duration_value)} onChange={(e) => setV({ ...v, duration_value: e.target.value.replace(/[^\d]/g, "") })} />
        </div>
        <div>
          <span className={LABEL}>In</span>
          <div className="flex gap-1.5">
            {(["month", "day"] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setV({ ...v, duration_unit: u })}
                aria-pressed={v.duration_unit === u}
                className={`${choice(v.duration_unit === u)} h-11 flex-1`}
              >
                {u === "month" ? "Months" : "Days"}
              </button>
            ))}
          </div>
        </div>
        <div className="col-span-2">
          <label htmlFor="p-price" className={LABEL}>
            Normal price (₹)
          </label>
          <input id="p-price" inputMode="numeric" className={FIELD} value={String(v.price)} onChange={(e) => setV({ ...v, price: e.target.value.replace(/[^\d]/g, "") })} placeholder="600" />
        </div>
        <label className="col-span-2 flex items-center gap-2 text-[14px] text-navy">
          <input type="checkbox" checked={v.active} onChange={(e) => setV({ ...v, active: e.target.checked })} className="size-4 accent-accent" /> On sale (shows in admission and renewal)
        </label>
      </div>
      <Problem message={error} />
    </Dialog>
  );
}
