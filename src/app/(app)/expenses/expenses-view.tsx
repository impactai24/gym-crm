"use client";

import { useState } from "react";
import { ConfirmButton, Dialog, DialogButtons, Problem, useRun } from "@/components/dialog";
import { Download, Pencil, Plus, Trash2 } from "@/components/icons";
import { OwnerOnly } from "@/components/owner-only";
import { Empty, Panel } from "@/components/ui";
import { deleteExpenseAction, saveExpenseAction, type ExpenseInput } from "@/lib/actions";
import { fmtDate } from "@/lib/dates";
import { CTA, FIELD, LABEL, SECONDARY, SMALL, choice } from "@/lib/look";
import { inr } from "@/lib/money";
import { EXPENSE_CATEGORIES, PAY_MODES, payModeLabel, type Expense } from "@/lib/types";

export default function ExpensesView({ expenses, today, exportHref }: { expenses: Expense[]; today: string; exportHref: string }) {
  const [editing, setEditing] = useState<Expense | "new" | null>(null);
  const { run, error } = useRun();
  return (
    <>
      <div className="my-4 flex gap-2 sm:justify-end">
        <button type="button" className={`${CTA} flex-1 sm:flex-none`} onClick={() => setEditing("new")}>
          <Plus size={16} /> Add expense
        </button>
        <a href={exportHref} className={SECONDARY}>
          <Download size={15} /> Excel
        </a>
      </div>
      <Problem message={error} />
      <Panel title="Expenses" count={expenses.length}>
        {expenses.length === 0 ? (
          <Empty art="money" title="No expenses in this period" sub="Add rent, salary, electricity and other costs to see your real profit." />
        ) : (
          <ul>
            {expenses.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line px-4 py-3 last:border-b-0 sm:px-5">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-slate-900">{e.category}</div>
                  <div className="text-[14px] text-slate-600">
                    {fmtDate(e.spent_on)}, {payModeLabel(e.mode)}
                    {e.note && `, ${e.note}`}
                  </div>
                </div>
                <div className="font-display text-[18px] font-semibold text-navy">{inr(e.amount)}</div>
                <div className="flex gap-2">
                  <button type="button" className={SMALL} onClick={() => setEditing(e)}>
                    <Pencil size={13} aria-label={`Edit ${e.category}`} />
                  </button>
                  <OwnerOnly>
                    <ConfirmButton className={`${SMALL} text-rose-700`} label={<Trash2 size={13} aria-label={`Delete ${e.category}`} />} question="Delete this expense?" onConfirm={() => run(() => deleteExpenseAction(e.id)).then(() => undefined)} />
                  </OwnerOnly>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      {editing && <ExpenseDialog e={editing === "new" ? null : editing} today={today} onClose={() => setEditing(null)} />}
    </>
  );
}

function ExpenseDialog({ e, today, onClose }: { e: Expense | null; today: string; onClose: () => void }) {
  const [v, setV] = useState<ExpenseInput>(e ? { category: e.category, amount: String(e.amount), mode: e.mode, spent_on: e.spent_on, note: e.note } : { category: "Rent", amount: "", mode: "cash", spent_on: today, note: "" });
  const { run, busy, error } = useRun();
  return (
    <Dialog
      title={e ? "Edit expense" : "Add expense"}
      onClose={onClose}
      onSubmit={async (ev) => {
        ev.preventDefault();
        if (await run(() => saveExpenseAction(e?.id ?? null, v))) onClose();
      }}
      footer={<DialogButtons onClose={onClose} busy={busy} label="Save expense" />}
    >
      <span className={LABEL}>Spent on</span>
      <div className="flex flex-wrap gap-1.5">
        {EXPENSE_CATEGORIES.map((c) => (
          <button key={c} type="button" aria-pressed={v.category === c} onClick={() => setV({ ...v, category: c })} className={`${choice(v.category === c)} h-9 px-3.5`}>
            {c}
          </button>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="x-amount" className={LABEL}>
            Amount (₹)
          </label>
          <input id="x-amount" inputMode="numeric" className={FIELD} value={v.amount} onChange={(ev) => setV({ ...v, amount: ev.target.value.replace(/[^\d]/g, "") })} />
        </div>
        <div>
          <label htmlFor="x-date" className={LABEL}>
            Date
          </label>
          <input id="x-date" type="date" max={today} className={FIELD} value={v.spent_on} onChange={(ev) => ev.target.value && setV({ ...v, spent_on: ev.target.value })} />
        </div>
      </div>
      <span className={`${LABEL} mt-4`}>Paid by</span>
      <div className="flex flex-wrap gap-1.5">
        {PAY_MODES.map((m) => (
          <button key={m.value} type="button" aria-pressed={v.mode === m.value} onClick={() => setV({ ...v, mode: m.value })} className={`${choice(v.mode === m.value)} h-9 px-3.5`}>
            {m.label}
          </button>
        ))}
      </div>
      <label htmlFor="x-note" className={`${LABEL} mt-4`}>
        Note <span className="font-normal text-slate-500">(optional)</span>
      </label>
      <input id="x-note" className={FIELD} value={v.note} onChange={(ev) => setV({ ...v, note: ev.target.value })} />
      <Problem message={error} />
    </Dialog>
  );
}
