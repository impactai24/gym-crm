"use client";

import { useState } from "react";
import { Minus, Plus } from "@/components/icons";
import { FIELD, LABEL, choice } from "@/lib/look";
import { planEnd, fmtDate } from "@/lib/dates";
import { discountPercent, inr, toRupees } from "@/lib/money";
import { PAY_MODES, type PayMode, type Plan } from "@/lib/types";
import { PlanPlate } from "./art";
import type { MembershipInput, PaymentInput } from "@/lib/actions";
import { InfoTip } from "@/components/info-tip";

/*
 * The plan + price + payment part of the admission form and the renew dialog.
 * Picking a plan fills the end date and price; the owner can still change both
 * (a discount shows up as soon as the final price is lower than the normal price).
 */

export interface MsForm {
  plan_id: string;
  quantity: number;
  start_date: string;
  end_date: string;
  final_price: string;
  admission_fee: string;
  notes: string;
  amount: string;
  amountTouched: boolean;
  mode: PayMode;
  paid_on: string;
}

export function initialMsForm(plans: Plan[], opts: { planId?: string | null; quantity?: number; start: string; today: string; admissionFee?: number }): MsForm {
  const plan = plans.find((p) => p.id === opts.planId) ?? plans[0];
  const quantity = opts.quantity ?? 1;
  const list = plan ? plan.price * quantity : 0;
  const fee = opts.admissionFee ?? 0;
  return {
    plan_id: plan?.id ?? "",
    quantity,
    start_date: opts.start,
    end_date: plan ? planEnd(opts.start, plan.duration_value, plan.duration_unit, quantity) : opts.start,
    final_price: String(list),
    admission_fee: String(fee),
    notes: "",
    amount: String(list + fee),
    amountTouched: false,
    mode: "cash",
    paid_on: opts.today,
  };
}

export function useMsForm(plans: Plan[], initial: MsForm) {
  const [form, setForm] = useState<MsForm>(initial);
  function set(patch: Partial<MsForm>) {
    setForm((prev) => {
      const next = { ...prev, ...patch };
      const plan = plans.find((p) => p.id === next.plan_id);
      // A new plan, count or start date recalculates the end date; a new plan or count resets the price.
      if (plan && ("plan_id" in patch || "quantity" in patch || "start_date" in patch)) {
        next.end_date = planEnd(next.start_date, plan.duration_value, plan.duration_unit, next.quantity);
      }
      if (plan && ("plan_id" in patch || "quantity" in patch)) next.final_price = String(plan.price * next.quantity);
      if (!next.amountTouched && !("amount" in patch)) {
        const payable = (toRupees(next.final_price) || 0) + (toRupees(next.admission_fee) || 0);
        next.amount = String(payable);
      }
      return next;
    });
  }
  return { form, set };
}

export function msInputs(form: MsForm): { membership: MembershipInput; payment: PaymentInput } {
  return {
    membership: {
      plan_id: form.plan_id,
      quantity: form.quantity,
      start_date: form.start_date,
      end_date: form.end_date,
      final_price: form.final_price,
      admission_fee: form.admission_fee,
      notes: form.notes,
    },
    payment: { amount: form.amount, mode: form.mode, paid_on: form.paid_on, note: "" },
  };
}

export function MembershipFields({
  plans,
  form,
  set,
  showAdmissionFee,
}: {
  plans: Plan[];
  form: MsForm;
  set: (patch: Partial<MsForm>) => void;
  showAdmissionFee?: boolean;
}) {
  const plan = plans.find((p) => p.id === form.plan_id);
  const list = plan ? plan.price * form.quantity : 0;
  const final = toRupees(form.final_price);
  const fee = toRupees(form.admission_fee);
  const amount = toRupees(form.amount);
  const payable = (Number.isNaN(final) ? 0 : final) + (Number.isNaN(fee) ? 0 : fee);
  const balance = payable - (Number.isNaN(amount) ? 0 : amount);
  const off = !Number.isNaN(final) && final < list ? list - final : 0;

  if (plans.length === 0) {
    return (
      <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
        No plans yet. Add your plans (e.g. 1 Month ₹600) on the <a className="font-semibold underline" href="/plans">Plans</a> page first.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <span className={LABEL}>Plan</span>
        <div className="grid grid-cols-4 gap-1 sm:flex sm:flex-wrap sm:gap-2" role="radiogroup" aria-label="Plan">
          {plans.map((p) => {
            const on = p.id === form.plan_id;
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => set({ plan_id: p.id, quantity: 1 })}
                className={`flex min-w-0 flex-col items-center rounded-2xl border px-1 pb-2 pt-2 text-center transition-colors sm:w-[96px] ${on ? "border-ink bg-accent-tint shadow-[0_0_0_1px_#003783]" : "border-transparent hover:bg-paper"}`}
              >
                <span className="relative">
                  <PlanPlate value={p.duration_value} unit={p.duration_unit} className="size-[60px]" />
                  {on && (
                    <svg viewBox="0 0 20 20" className="absolute -right-1 -top-1 size-5" aria-hidden="true">
                      <circle cx="10" cy="10" r="9" fill="#003783" stroke="#fff" strokeWidth="2" />
                      <path d="m6 10.2 2.8 2.8 5-5.6" fill="none" stroke="#fff" strokeWidth="2" />
                    </svg>
                  )}
                </span>
                <span className="mt-1 w-full truncate text-[13px] font-medium text-slate-600">{p.name}</span>
                <span className="text-[15px] font-semibold leading-tight text-navy">{inr(p.price)}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex items-center gap-3">
          <span className="text-[14px] font-semibold text-navy">How many times</span>
          <div className="inline-flex items-center rounded-full border border-line bg-card">
            <button type="button" aria-label="One less" disabled={form.quantity <= 1} onClick={() => set({ quantity: form.quantity - 1 })} className="flex size-9 items-center justify-center text-navy/70 hover:text-navy disabled:opacity-30">
              <Minus size={16} />
            </button>
            <span className="w-8 text-center font-semibold" aria-live="polite">
              {form.quantity}
            </span>
            <button type="button" aria-label="One more" disabled={form.quantity >= 24} onClick={() => set({ quantity: form.quantity + 1 })} className="flex size-9 items-center justify-center text-navy/70 hover:text-navy disabled:opacity-30">
              <Plus size={16} />
            </button>
          </div>
          {plan && form.quantity > 1 && (
            <span className="text-[14px] text-slate-500">
              {plan.name} × {form.quantity} = {inr(list)}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="ms-start" className={LABEL}>
            Start date
          </label>
          <input id="ms-start" type="date" className={FIELD} value={form.start_date} onChange={(e) => e.target.value && set({ start_date: e.target.value })} />
        </div>
        <div>
          <div className="flex items-center gap-1"><label htmlFor="ms-end" className={LABEL}>
            Valid till
          </label><InfoTip about="Valid till" className="mb-1.5">Filled from the plan. Change it if you are giving extra days.</InfoTip></div>
          <input id="ms-end" type="date" className={FIELD} value={form.end_date} min={form.start_date} onChange={(e) => e.target.value && set({ end_date: e.target.value })} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <span className={LABEL}>Normal price</span>
          <div className={`${FIELD} flex items-center bg-slate-50 text-slate-500`}>{inr(list)}</div>
        </div>
        <div>
          <label htmlFor="ms-final" className={LABEL}>
            Final price
          </label>
          <input id="ms-final" inputMode="numeric" className={FIELD} value={form.final_price} onChange={(e) => set({ final_price: e.target.value.replace(/[^\d]/g, "") })} />
        </div>
        <div className="col-span-2 -mt-1 min-h-5 text-[14px]">
          {Number.isNaN(final) ? (
            <span className="text-rose-600">Enter a whole amount.</span>
          ) : off > 0 ? (
            <span className="font-semibold text-good">
              Discount {inr(off)} ({discountPercent(list, final)}% off {inr(list)})
            </span>
          ) : final > list ? (
            <span className="text-slate-500">{inr(final - list)} more than the normal price.</span>
          ) : (
            <span className="text-slate-500">No discount.</span>
          )}
        </div>
      </div>

      {showAdmissionFee && (
        <div>
          <label htmlFor="ms-fee" className={LABEL}>
            Admission / joining fee <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <input id="ms-fee" inputMode="numeric" className={FIELD} value={form.admission_fee} onChange={(e) => set({ admission_fee: e.target.value.replace(/[^\d]/g, "") })} />
        </div>
      )}

      <div className="rounded-2xl bg-paper p-4">
        <div className="flex items-baseline justify-between">
          <span className="text-[14px] font-semibold text-navy">Total to pay</span>
          <span className="font-display text-[18px] font-semibold text-navy">{inr(payable)}</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="col-span-2 sm:col-span-1">
            <label htmlFor="ms-amount" className={LABEL}>
              Amount received now
            </label>
            <div className="flex gap-2">
              <input
                id="ms-amount"
                inputMode="numeric"
                className={FIELD}
                value={form.amount}
                onChange={(e) => set({ amount: e.target.value.replace(/[^\d]/g, ""), amountTouched: true })}
              />
              <button type="button" onClick={() => set({ amount: String(payable), amountTouched: false })} className="shrink-0 rounded-xl bg-accent-tint px-3 text-[14px] font-semibold text-accent-dim  hover:bg-slate-200">
                Full
              </button>
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label htmlFor="ms-paid-on" className={LABEL}>
              Paid on
            </label>
            <input id="ms-paid-on" type="date" className={FIELD} value={form.paid_on} onChange={(e) => e.target.value && set({ paid_on: e.target.value })} />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Payment mode">
          {PAY_MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              role="radio"
              aria-checked={form.mode === m.value}
              onClick={() => set({ mode: m.value })}
              className={`${choice(form.mode === m.value)} h-9 px-3.5`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <p className={`mt-3 text-[14px] font-semibold ${balance > 0 ? "text-amber-700" : balance < 0 ? "text-rose-600" : "text-good"}`}>
          {balance > 0
            ? `Balance ${inr(balance)} will show as due.`
            : balance < 0
              ? `Received is ${inr(-balance)} more than the total.`
              : `Fully paid, valid till ${fmtDate(form.end_date)}`}
        </p>
      </div>

      <div>
        <label htmlFor="ms-notes" className={LABEL}>
          Note <span className="font-normal text-slate-500">(optional)</span>
        </label>
        <input id="ms-notes" className={FIELD} placeholder="e.g. Diwali offer, friend referral" value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
      </div>
    </div>
  );
}
