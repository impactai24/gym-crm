import { getGym } from "@/lib/data";
import { todayIST } from "@/lib/dates";
import { PageHead } from "@/components/ui";
import AdmissionForm from "./admission-form";

export const metadata = { title: "New admission" };

export default async function NewAdmissionPage() {
  const today = todayIST();
  const { plans } = await getGym(today);
  return (
    <>
      <PageHead title="New admission" sub="Member details, plan and the fee received — saved together." />
      <AdmissionForm plans={plans.filter((p) => p.active)} today={today} />
    </>
  );
}
