import { PageHead } from "@/components/ui";
import { isOwner } from "@/lib/auth";
import { getGym } from "@/lib/data";
import { todayIST } from "@/lib/dates";
import { CARD } from "@/lib/look";
import { storageLabel } from "@/lib/store";
import SettingsForm from "./settings-form";
import AttendanceSwitch from "./attendance-switch";
import PasswordForm from "./password-form";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { gym, session } = await getGym(todayIST());
  const owner = isOwner(session);
  const user = session.kind === "user" ? session.user : null;
  return (
    <>
      <PageHead title="Settings" art="settings" />
      {owner ? (
        <>
          <AttendanceSwitch on={Boolean(gym.attendance_on)} />
          <SettingsForm
            gym={{
              name: gym.name,
              phone: gym.phone,
              address: gym.address,
              whatsapp_phone: gym.whatsapp_phone,
              reminder_days: gym.reminder_days,
              expiring_tpl: gym.expiring_tpl,
              expired_tpl: gym.expired_tpl,
              dues_tpl: gym.dues_tpl,
              receipt_tpl: gym.receipt_tpl,
              absent_tpl: gym.absent_tpl,
              birthday_tpl: gym.birthday_tpl,
            }}
            storage={session.kind === "super" ? storageLabel() : null}
          />
        </>
      ) : (
        <p className={`${CARD} px-4 py-3 text-[15px] text-slate-600 sm:px-6`}>Only the owner can change gym settings.</p>
      )}
      {user && <PasswordForm name={user.name} phone={user.phone} />}
    </>
  );
}
