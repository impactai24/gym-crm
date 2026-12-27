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
      <PageHead title="Plans" art="plans" sub="Your membership plans and their normal price. You can still give a discount at admission or renewal." />
      <PlansView plans={plans} usage={usage} running={summaries.filter((s) => s.status !== "left" && s.memberships.some((m) => m.start_date <= today && m.end_date >= today)).length} />
    </>
  );
}
