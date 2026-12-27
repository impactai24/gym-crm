import { PageHead } from "@/components/ui";
import { requireSuper } from "@/lib/auth";
import { planEnd, todayIST } from "@/lib/dates";
import NewGymForm from "./new-gym-form";

export const metadata = { title: "Add gym" };

export default async function NewGymPage() {
  // Checked here as well as in the layout: Next can render a page without its layout, so the layout alone is not a lock.
  await requireSuper();
  const today = todayIST();
  return (
    <>
      <PageHead back={{ href: "/admin", label: "All gyms" }} title="Add gym" art="gyms" sub="The gym and its owner's login. The owner can sign in as soon as you save." />
      <NewGymForm
        paidPicks={[1, 3, 6, 12].map((m) => ({ label: m === 12 ? "1 year" : `${m} mo`, date: planEnd(today, m, "month") }))}
      />
    </>
  );
}
