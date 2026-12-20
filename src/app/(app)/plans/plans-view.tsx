"use client";

import { useState } from "react";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { deletePlanAction, savePlanAction, type PlanInput } from "@/lib/actions";
import { CARD, FIELD, HINT, LABEL, PRIMARY, SMALL } from "@/lib/look";
import { inr } from "@/lib/money";
import type { Plan } from "@/lib/types";
import { ConfirmButton, Dialog, DialogButtons, Problem, useRun } from "@/components/dialog";
import { Empty, Pill } from "@/components/ui";

const SUGGESTED: PlanInput[] = [
  { name: "1 Month", duration_value: 1, duration_unit: "month", price: 600, active: true },
  { name: "3 Months", duration_value: 3, duration_unit: "month", price: 1600, active: true },
  { name: "6 Months", duration_value: 6, duration_unit: "month", price: 3000, active: true },
  { name: "12 Months", duration_value: 12, duration_unit: "month", price: 5500, active: true },
];

const durationText = (p: Pick<Plan, "duration_value" | "duration_unit">) =>
  `${p.duration_value} ${p.duration_unit === "day" ? (p.duration_value === 1 ? "day" : "days") : p.duration_value === 1 ? "month" : "months"}`;

export default function PlansView({ plans, usage }: { plans: Plan[]; usage: Record<string, { sold: number; current: number }> }) {
  const [editing, setEditing] = useState<Plan | "new" | null>(null);
  const { run, busy, error } = useRun();

  return (
    <>
      <div className="mb-4 flex justify-end">
        <button type="button" className={PRIMARY} onClick={() => setEditing("new")}>
          <Plus size={16} /> Add plan
        </button>
      </div>

      {plans.length === 0 ? (
        <section className={CARD}>
          <Empty
            icon={Tags}
            title="No plans yet"
            sub="Add the plans you sell, or start with these common ones and change the prices."
            action={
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
            }
          />
        </section>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {plans.map((p) => {
            const u = usage[p.id] ?? { sold: 0, current: 0 };
            return (
              <section key={p.id} className={`${CARD} flex flex-col p-5 ${p.active ? "" : "opacity-60"}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold tracking-tight text-navy">{p.name}</h2>
                    <p className="text-xs text-slate-500">{durationText(p)}</p>
                  </div>
                  {p.active ? <Pill tone="good">On sale</Pill> : <Pill>Off</Pill>}
                </div>
                <div className="mt-4 font-display text-[30px] font-bold leading-none tracking-[-0.03em] text-ink">{inr(p.price)}</div>
                {p.duration_unit === "month" && p.duration_value > 1 && <p className="mt-1 text-xs text-slate-500">{inr(Math.round(p.price / p.duration_value))} a month</p>}
                <p className="mt-3 text-xs text-slate-500">
                  {u.current} active on this plan · sold {u.sold} time{u.sold === 1 ? "" : "s"}
                </p>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-navy/[0.06] pt-4">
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
              </section>
            );
          })}
        </div>
      )}
      <Problem message={error} />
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
                className={`h-11 flex-1 rounded-xl text-[13px] font-semibold ring-1 ${v.duration_unit === u ? "bg-navy text-white ring-navy" : "bg-white text-navy/70 ring-navy/10"}`}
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
        <label className="col-span-2 flex items-center gap-2 text-[13px] text-navy">
          <input type="checkbox" checked={v.active} onChange={(e) => setV({ ...v, active: e.target.checked })} className="size-4 accent-[#0284C7]" /> On sale (shows in admission and renewal)
        </label>
      </div>
      <Problem message={error} />
    </Dialog>
  );
}
