import { PageHead } from "@/components/ui";
import { enquiriesDue, getGym } from "@/lib/data";
import { todayIST } from "@/lib/dates";
import { waLink } from "@/lib/whatsapp";
import EnquiriesView from "./enquiries-view";

export const metadata = { title: "Enquiries" };

export default async function EnquiriesPage() {
  const today = todayIST();
  const { enquiries, gym, members } = await getGym(today);
  const memberByPhone = new Map(members.map((m) => [m.phone, m.id]));
  const rows = enquiries.map((e) => ({
    e,
    memberId: memberByPhone.get(e.phone) ?? null,
    href: waLink(e.phone, `Hi ${e.name.split(/\s+/)[0]},\nThank you for asking about ${gym.name}. Would you like to visit us and see the gym? Tell me a time that suits you.`),
  }));
  const due = enquiriesDue(enquiries, today).length;
  return (
    <>
      <PageHead title="Enquiries" art="enquiries" sub={due ? `${due} to call today` : "People who asked about joining. Nobody to call today."} />
      <EnquiriesView rows={rows} today={today} />
    </>
  );
}
