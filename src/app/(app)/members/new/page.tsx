import { getGym } from "@/lib/data";
import { todayIST } from "@/lib/dates";
import { PageHead } from "@/components/ui";
import AdmissionForm from "./admission-form";

export const metadata = { title: "New admission" };

export default async function NewAdmissionPage({ searchParams }: { searchParams: Promise<{ enquiry?: string }> }) {
  const { enquiry } = await searchParams;
  const today = todayIST();
  const { plans, enquiries } = await getGym(today);
  // Coming from an enquiry: their name, number and note are filled in already.
  const from = enquiries.find((e) => e.id === enquiry && e.status === "open");
  return (
    <>
      <PageHead title="New admission" art="admission" sub="Member details, plan and the fee received, saved together." />
      <AdmissionForm plans={plans.filter((p) => p.active)} today={today} from={from ? { name: from.name, phone: from.phone, notes: from.note } : undefined} />
    </>
  );
}
