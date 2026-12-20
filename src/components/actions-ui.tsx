"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { IndianRupee, MessageCircle, RefreshCw } from "lucide-react";
import { addPaymentAction, logReminderAction, renewAction } from "@/lib/actions";
import { addDays, fmtDate } from "@/lib/dates";
import { SECONDARY, PRIMARY, SMALL, SMALL_PRIMARY, WHATSAPP, FIELD, LABEL } from "@/lib/look";
import { inr } from "@/lib/money";
import { PAY_MODES, type PayMode, type Plan, type ReminderKind } from "@/lib/types";
import { Dialog, DialogButtons, Problem, useRun } from "./dialog";
import { MembershipFields, initialMsForm, msInputs, useMsForm } from "./membership-fields";

/* Buttons that open a dialog or WhatsApp. Used on the dashboard, member list, member page and reminders. */

export interface MemberLite {
  id: string;
  name: string;
  phone: string;
}

export interface LatestLite {
  id: string;
  plan_id: string | null;
  quantity: number;
  end_date: string;
}

// ---------------- WhatsApp ----------------

/**
 * Opens WhatsApp with the message typed in (the owner presses Send there) and records that the reminder
 * went, so the reminder list moves on and nobody gets it twice.
 */
export function WhatsAppButton({
  href,
  memberId,
  membershipId,
  kind,
  label = "WhatsApp",
  sentLabel,
  big,
}: {
  href: string;
  memberId: string;
  membershipId: string | null;
  kind: ReminderKind;
  label?: string;
  sentLabel?: string;
  big?: boolean;
}) {
  const { run } = useRun();
  const [sent, setSent] = useState(false);
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => {
        setSent(true);
        void run(() => logReminderAction(memberId, membershipId, kind));
      }}
      className={big ? WHATSAPP.replace("h-8", "h-10").replace("text-xs", "text-sm").replace("px-3", "px-4") : WHATSAPP}
    >
      <MessageCircle size={big ? 16 : 14} />
      {sent && sentLabel ? sentLabel : label}
    </a>
  );
}

// ---------------- Renew ----------------

export function RenewButton({
  member,
  latest,
  oldDue,
  plans,
  today,
  small = true,
  label = "Renew",
}: {
  member: MemberLite;
  latest: LatestLite | null;
  oldDue: number;
  plans: Plan[];
  today: string;
  small?: boolean;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={small ? SMALL_PRIMARY : PRIMARY} onClick={() => setOpen(true)}>
        <RefreshCw size={small ? 13 : 15} /> {label}
      </button>
      {open && <RenewDialog member={member} latest={latest} oldDue={oldDue} plans={plans} today={today} onClose={() => setOpen(false)} />}
    </>
  );
}

function RenewDialog({ member, latest, oldDue, plans, today, onClose }: { member: MemberLite; latest: LatestLite | null; oldDue: number; plans: Plan[]; today: string; onClose: () => void }) {
  const active = plans.filter((p) => p.active);
  // A renewal before the plan ends starts the day after it ends, so no days are lost.
  const start = latest && latest.end_date >= today ? addDays(latest.end_date, 1) : today;
  const lastPlanActive = latest?.plan_id && active.some((p) => p.id === latest.plan_id);
  const { form, set } = useMsForm(active, initialMsForm(active, { planId: lastPlanActive ? latest!.plan_id : null, quantity: lastPlanActive ? latest!.quantity : 1, start, today }));
  const { run, busy, error } = useRun();
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { membership, payment } = msInputs(form);
    const res = await run(() => renewAction(member.id, membership, payment));
    // The row this dialog came from may vanish once renewed, so the next step opens on its own page:
    // the receipt (to send on WhatsApp) or, with nothing paid yet, the member.
    if (res) router.push(res.paymentId ? `/receipt/${res.paymentId}?done=renewed` : `/members/${member.id}`);
  }

  return (
    <Dialog
      title={`Renew ${member.name}`}
      sub={latest ? `Current plan ${latest.end_date < today ? "ended" : "ends"} ${fmtDate(latest.end_date)}` : "No plan yet"}
      onClose={onClose}
      onSubmit={submit}
      footer={<DialogButtons onClose={onClose} busy={busy} label="Renew & save payment" disabled={active.length === 0} />}
    >
      {oldDue > 0 && (
        <p className="mb-4 rounded-xl bg-amber-50 px-3 py-2 text-[13px] text-amber-800 ring-1 ring-amber-200">
          {inr(oldDue)} is still due from earlier. Collect it separately with <b>Collect payment</b>.
        </p>
      )}
      <MembershipFields plans={active} form={form} set={set} showAdmissionFee={false} />
      <Problem message={error} />
    </Dialog>
  );
}

// ---------------- Collect payment ----------------

export interface DueLite {
  id: string;
  plan_name: string;
  end_date: string;
  due: number;
}

export function CollectButton({ member, dues, today, small = true }: { member: MemberLite; dues: DueLite[]; today: string; small?: boolean }) {
  const [open, setOpen] = useState(false);
  if (dues.length === 0) return null;
  return (
    <>
      <button type="button" className={small ? SMALL : SECONDARY} onClick={() => setOpen(true)}>
        <IndianRupee size={small ? 13 : 15} /> Collect {inr(dues.reduce((n, d) => n + d.due, 0))}
      </button>
      {open && <CollectDialog member={member} dues={dues} today={today} onClose={() => setOpen(false)} />}
    </>
  );
}

function CollectDialog({ member, dues, today, onClose }: { member: MemberLite; dues: DueLite[]; today: string; onClose: () => void }) {
  const [membershipId, setMembershipId] = useState(dues[0]!.id);
  const target = dues.find((d) => d.id === membershipId) ?? dues[0]!;
  const [amount, setAmount] = useState(String(target.due));
  const [mode, setMode] = useState<PayMode>("cash");
  const [paidOn, setPaidOn] = useState(today);
  const [note, setNote] = useState("");
  const { run, busy, error } = useRun();
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await run(() => addPaymentAction(target.id, { amount, mode, paid_on: paidOn, note }));
    if (res?.paymentId) router.push(`/receipt/${res.paymentId}?done=paid`);
  }

  return (
    <Dialog title="Collect payment" sub={member.name} onClose={onClose} onSubmit={submit} footer={<DialogButtons onClose={onClose} busy={busy} label="Save payment" />}>
      <div className="space-y-4">
        {dues.length > 1 && (
          <div>
            <span className={LABEL}>For which plan</span>
            <div className="space-y-2">
              {dues.map((d) => (
                <label key={d.id} className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-navy/10 has-[:checked]:ring-2 has-[:checked]:ring-accent">
                  <span className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="ms"
                      checked={d.id === membershipId}
                      onChange={() => {
                        setMembershipId(d.id);
                        setAmount(String(d.due));
                      }}
                      className="accent-[#0284C7]"
                    />
                    <span>
                      <span className="block font-semibold text-navy">{d.plan_name}</span>
                      <span className="block text-xs text-slate-500">till {fmtDate(d.end_date)}</span>
                    </span>
                  </span>
                  <span className="font-semibold text-amber-700">{inr(d.due)} due</span>
                </label>
              ))}
            </div>
          </div>
        )}
        {dues.length === 1 && (
          <p className="rounded-xl bg-white px-3.5 py-2.5 text-[13px] ring-1 ring-navy/10">
            <b className="text-navy">{target.plan_name}</b> (till {fmtDate(target.end_date)}) — <b className="text-amber-700">{inr(target.due)} due</b>
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="pay-amount" className={LABEL}>
              Amount received
            </label>
            <input id="pay-amount" inputMode="numeric" className={FIELD} value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))} />
          </div>
          <div>
            <label htmlFor="pay-date" className={LABEL}>
              Paid on
            </label>
            <input id="pay-date" type="date" className={FIELD} value={paidOn} onChange={(e) => e.target.value && setPaidOn(e.target.value)} />
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Payment mode">
          {PAY_MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              role="radio"
              aria-checked={mode === m.value}
              onClick={() => setMode(m.value)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition ${mode === m.value ? "bg-navy text-white ring-navy" : "bg-white text-navy/70 ring-navy/10 hover:ring-navy/25"}`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <div>
          <label htmlFor="pay-note" className={LABEL}>
            Note <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <input id="pay-note" className={FIELD} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
      </div>
      <Problem message={error} />
    </Dialog>
  );
}
