import { RangeTabs } from "@/components/range-tabs";
import { Figure, Figures, PageHead } from "@/components/ui";
import { getGym } from "@/lib/data";
import { todayIST } from "@/lib/dates";
import { inr } from "@/lib/money";
import { rangeLabel, resolveRange, type RangeParams } from "@/lib/ranges";
import { gymStore } from "@/lib/store";
import type { Expense } from "@/lib/types";
import ExpensesView from "./expenses-view";

export const metadata = { title: "Expenses" };

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<RangeParams> }) {
  const today = todayIST();
  const r = resolveRange(await searchParams, today);
  const { gym, payments } = await getGym(today);
  const expenses = (await gymStore(gym.id).between<Expense>("gym_expenses", "spent_on", r.from, r.to)).sort((a, b) => b.spent_on.localeCompare(a.spent_on) || b.created_at.localeCompare(a.created_at));
  const spent = expenses.reduce((n, e) => n + e.amount, 0);
  const collected = payments.filter((p) => p.paid_on >= r.from && p.paid_on <= r.to).reduce((n, p) => n + p.amount, 0);
  return (
    <>
      <PageHead title="Expenses" art="expenses" sub={rangeLabel(r)} />
      <RangeTabs path="/expenses" r={r} today={today} />
      <Figures cols="grid-cols-3">
        <Figure label="Spent" value={inr(spent)} sub={`${expenses.length} ${expenses.length === 1 ? "entry" : "entries"}`} />
        <Figure label="Collected" value={inr(collected)} />
        <Figure label={collected >= spent ? "Profit" : "Loss"} value={inr(Math.abs(collected - spent))} tone={collected >= spent ? "good" : "bad"} />
      </Figures>
      <ExpensesView expenses={expenses} today={today} exportHref={`/api/export/expenses?from=${r.from}&to=${r.to}`} />
    </>
  );
}
