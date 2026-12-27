"use client";

import { useEffect, useState } from "react";
import { ChevronRight, CheckCircle2, Database, WhatsApp, RotateCcw } from "@/components/icons";
import { saveSettingsAction } from "@/lib/actions";
import { CARD, SECTION, FIELD, LABEL, PLAIN, PRIMARY } from "@/lib/look";
import { fmtPhone } from "@/lib/phone";
import { DEFAULT_TEMPLATES, TEMPLATE_FIELDS } from "@/lib/types";
import { fillTemplate } from "@/lib/whatsapp";
import { Problem, useRun } from "@/components/dialog";
import { InfoTip } from "@/components/info-tip";

type TplKey = keyof typeof DEFAULT_TEMPLATES;
const TEMPLATES: { key: TplKey; title: string; when: string }[] = [
  { key: "expiring_tpl", title: "Plan ending soon", when: "Sent before the plan ends" },
  { key: "expired_tpl", title: "Plan ended", when: "Sent after the plan has ended" },
  { key: "dues_tpl", title: "Fees due", when: "Sent when part of the fee is unpaid" },
  { key: "receipt_tpl", title: "Payment receipt", when: "Sent from the receipt page after a payment" },
  { key: "absent_tpl", title: "Not coming", when: "Sent from Attendance to members who stopped coming" },
  { key: "birthday_tpl", title: "Birthday", when: "Sent from Reminders on their birthday" },
];

export interface GymSettings {
  name: string;
  phone: string;
  address: string;
  whatsapp_phone: string;
  reminder_days: number;
  expiring_tpl: string;
  expired_tpl: string;
  dues_tpl: string;
  receipt_tpl: string;
  absent_tpl: string;
  birthday_tpl: string;
}

export default function SettingsForm({ gym, storage }: { gym: GymSettings; storage: string | null }) {
  const [v, setV] = useState({ ...gym, reminder_days: String(gym.reminder_days) });
  // What is saved now, to know when there is something to save.
  const [base, setBase] = useState(v);
  const { run, busy, error } = useRun();
  const [saved, setSaved] = useState(false);
  const dirty = (Object.keys(v) as (keyof typeof v)[]).some((k) => v[k] !== base[k]);
  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 2500);
    return () => clearTimeout(t);
  }, [saved]);
  const set = (patch: Partial<typeof v>) => {
    setSaved(false);
    setV((x) => ({ ...x, ...patch }));
  };

  const sample = {
    name: "Rahul",
    gym: v.name || "My Gym",
    gym_phone: fmtPhone(v.phone.replace(/\D/g, "").slice(-10) || v.whatsapp_phone),
    plan: "1 Month",
    end_date: "6 Dec 2026",
    days_left: `${v.reminder_days || 2} din baaki`,
    days_away: "5",
    dues: "₹200",
    amount: "₹600",
    mode: "UPI",
    paid_on: "4 Dec 2026",
    receipt_no: "101",
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (await run(() => saveSettingsAction({ ...v, reminder_days: Number(v.reminder_days) }))) {
      setBase(v);
      setSaved(true);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <section className={`${CARD} p-4 sm:p-6`}>
        <p className={SECTION}>Gym</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <div className="flex items-center gap-1"><label htmlFor="s-name" className={LABEL}>
              Gym name
            </label><InfoTip about="Gym name" className="mb-1.5">Shown at the top, on receipts and in messages as {"{gym}"}.</InfoTip></div>
            <input id="s-name" className={FIELD} value={v.name} onChange={(e) => set({ name: e.target.value })} />
          </div>
          <div>
            <div className="flex items-center gap-1"><label htmlFor="s-phone" className={LABEL}>
              Gym phone
            </label><InfoTip about="Gym phone" className="mb-1.5">In messages as {"{gym_phone}"}. Leave it empty to use the WhatsApp number.</InfoTip></div>
            <input id="s-phone" type="tel" inputMode="tel" autoComplete="off" className={FIELD} value={v.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="Printed on receipts" />
          </div>
          <div className="sm:col-span-2 flex items-center gap-3 rounded-2xl bg-paper px-4 py-3 text-[15px] text-slate-700">
            <WhatsApp size={18} className="shrink-0" />
            <span>
              {v.whatsapp_phone ? (
                <>
                  WhatsApp <b className="text-navy">{fmtPhone(v.whatsapp_phone)}</b>{" "}
                  <InfoTip about="WhatsApp number">Send reminders from the phone where this number&apos;s WhatsApp is open. Only your Gym Manager admin can change it.</InfoTip>
                </>
              ) : (
                <>No WhatsApp number yet. Ask your Gym Manager admin to add it.</>
              )}
            </span>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="s-address" className={LABEL}>
              Address
            </label>
            <input id="s-address" className={FIELD} value={v.address} onChange={(e) => set({ address: e.target.value })} placeholder="Printed on receipts" />
          </div>
          <div>
            <label htmlFor="s-days" className={LABEL}>
              Send renewal reminder
            </label>
            <div className="flex items-center gap-2">
              <input id="s-days" inputMode="numeric" className={`${FIELD.replace("w-full", "w-20")} text-center`} value={v.reminder_days} onChange={(e) => set({ reminder_days: e.target.value.replace(/[^\d]/g, "").slice(0, 2) })} />
              <span className="text-[15px] text-slate-600">days before the plan ends</span>
            </div>
          </div>
        </div>
      </section>

      <section className={`${CARD} p-4 sm:p-6`}>
        <div className="flex items-center gap-1.5">
          <p className={SECTION}>WhatsApp messages</p>
          <InfoTip about="WhatsApp messages">
            Press a message to change its wording. These words fill in by themselves: {TEMPLATE_FIELDS.map((f) => <span key={f}><code>{f}</code> </span>)}
          </InfoTip>
        </div>
        <div className="mt-3 divide-y divide-line">
          {TEMPLATES.map((t) => (
            <details key={t.key} name="message" className="group">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-2 text-[15px] font-semibold text-navy">
                {t.title}
                <ChevronRight size={17} className="shrink-0 rotate-90 text-slate-500 transition-transform group-open:-rotate-90" />
              </summary>
              <div className="grid gap-3 pb-5 lg:grid-cols-2">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[14px] text-slate-500">
                    {t.when}
                    <button type="button" className="inline-flex items-center gap-1 font-semibold text-ink hover:underline" onClick={() => set({ [t.key]: DEFAULT_TEMPLATES[t.key] })}>
                      <RotateCcw size={12} /> Reset
                    </button>
                  </div>
                  <textarea aria-label={t.title} rows={5} className={FIELD} value={v[t.key]} onChange={(e) => set({ [t.key]: e.target.value })} />
                </div>
                <div>
                  <p className="mb-1.5 text-[14px] text-slate-500">How it looks</p>
                  <div className="whitespace-pre-line rounded-2xl rounded-tl-sm bg-slate-100 px-3.5 py-2.5 text-[14px] text-slate-800" aria-label={`${t.title} preview`}>
                    {fillTemplate(v[t.key] || DEFAULT_TEMPLATES[t.key], sample)}
                  </div>
                </div>
              </div>
            </details>
          ))}
        </div>
      </section>

      {storage && (
        <section className={`${CARD} flex items-start gap-3 p-5 text-[15px] text-slate-600 sm:p-6`}>
          <Database size={18} className="mt-0.5 shrink-0 text-slate-500" />
          <span>
            Super admin only: data is saved in <b className="text-navy">{storage}</b>.
          </span>
        </section>
      )}

      <Problem message={error} />
      {/* The save bar shows only when something changed, so it never sits on top of the page for nothing. */}
      {(dirty || saved) && (
        <div className="no-print fixed inset-x-3 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] rounded-[24px] border z-20 flex items-center gap-3 border-t border-line bg-card px-4 py-2.5 lg:sticky lg:inset-x-auto lg:bottom-4 lg:justify-end lg:rounded-2xl lg:border">
          {dirty ? (
            <>
              <span className="min-w-0 flex-1 text-[15px] text-slate-600 lg:flex-none">Not saved</span>
              <button type="button" disabled={busy} className={PLAIN} onClick={() => setV(base)}>
                Undo
              </button>
              <button type="submit" disabled={busy} className={`${PRIMARY} h-11 px-5`}>
                {busy ? "Saving…" : "Save settings"}
              </button>
            </>
          ) : (
            <span className="inline-flex flex-1 items-center justify-center gap-1.5 text-[14px] font-semibold text-good lg:flex-none">
              <CheckCircle2 size={16} /> Settings saved
            </span>
          )}
        </div>
      )}
    </form>
  );
}
