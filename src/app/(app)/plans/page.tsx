import { PageHead } from "@/components/ui";
import { getGym } from "@/lib/data";
import { todayIST } from "@/lib/dates";
import PlansView from "./plans-view";

export const metadata = { title: "Plans" };

export default async function PlansPage() {
  const today = todayIST();
  const { plans, memberships, summaries } = await getGym(today);
  const usage = Object.fromEntries(
    plans.map((p) => [
      p.id,
      {
        sold: memberships.filter((m) => m.plan_id === p.id).length,
        // Members whose latest plan is this one and who are still active.
        current: summaries.filter((s) => s.latest?.plan_id === p.id && (s.status === "active" || s.status === "expiring")).length,
      },
    ]),
  );
  return (
    <>
      <PageHead title="Plans" art="plans" info="The normal price of each plan; you can still give a discount at admission or renewal. A new price is only for new admissions and renewals, old receipts keep theirs. A plan that members have used can be turned off, not deleted." />
      <PlansView plans={plans} usage={usage} running={summaries.filter((s) => s.status !== "left" && s.memberships.some((m) => m.start_date <= today && m.end_date >= today)).length} />
    </>
  );
}
