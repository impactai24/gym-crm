"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Store } from "lucide-react";
import { createGymAction, openGymAction, type GymInput } from "@/lib/admin-actions";
import { CARD, EYEBROW, FIELD, LABEL, ORANGE, PRIMARY, SECONDARY } from "@/lib/look";
import { makePassword } from "@/lib/login-share";
import { normalizePhone } from "@/lib/phone";
import { Problem, useRun } from "@/components/dialog";
import { GymFields } from "../../gym-fields";
import { PasswordField } from "../../password-field";
import { ShareLogin } from "../../share-login";

const blankGym = (paidTill: string): GymInput => ({ name: "", city: "", address: "", phone: "", whatsapp_phone: "", paid_till: paidTill, admin_notes: "" });

export default function NewGymForm({ paidPicks }: { paidPicks: { label: string; date: string }[] }) {
  const paidTill = paidPicks[0]?.date ?? "";
  const [gym, setGym] = useState<GymInput>(blankGym(paidTill));
  const [owner, setOwner] = useState({ name: "", phone: "", password: "" });
  const [done, setDone] = useState<{ gymId: string; gym: string; name: string; phone: string; password: string } | null>(null);
  const { run, busy, error } = useRun();

  // A fresh password once the page is open (the browser makes it, so it never sits in the page's HTML).
  useEffect(() => {
    if (!done) setOwner((o) => (o.password ? o : { ...o, password: makePassword() }));
  }, [done]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await run(() => createGymAction(gym, owner));
    if (res) {
      setDone({ gymId: res.gymId, gym: gym.name.trim(), name: owner.name.trim(), phone: normalizePhone(owner.phone), password: owner.password });
      window.scrollTo({ top: 0 });
    }
  }

  if (done) {
    return (
      <section className={`${CARD} p-5 sm:p-6`}>
        <p className="flex items-center gap-2 font-semibold text-good">
          <CheckCircle2 size={20} /> {done.gym} is added
        </p>
        <p className="mt-1 text-[13px] text-slate-600">Send {done.name} their login. They sign in with their mobile number.</p>
        <div className="mt-4">
          <ShareLogin name={done.name} gym={done.gym} phone={done.phone} password={done.password} />
        </div>
        <div className="mt-4 grid gap-2 sm:flex">
          <form action={openGymAction.bind(null, done.gymId)}>
            <button className={`${PRIMARY} h-11 w-full`}>
              <Store size={16} /> Open gym to set up plans
            </button>
          </form>
          <Link href={`/admin/gyms/${done.gymId}`} className={`${SECONDARY} h-11`}>
            Gym page
          </Link>
          <button
            type="button"
            className={`${SECONDARY} h-11`}
            onClick={() => {
              setGym(blankGym(paidTill));
              setOwner({ name: "", phone: "", password: "" });
              setDone(null);
            }}
          >
            Add another gym
          </button>
        </div>
      </section>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4 pb-24 lg:pb-0">
      <section className={`${CARD} p-5 sm:p-6`}>
        <p className={EYEBROW}>Gym</p>
        <div className="mt-4">
          <GymFields v={gym} set={(p) => setGym((g) => ({ ...g, ...p }))} paidPicks={paidPicks} />
        </div>
      </section>

      <section className={`${CARD} p-5 sm:p-6`}>
        <p className={EYEBROW}>Owner&apos;s login</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="o-name" className={LABEL}>
              Owner name *
            </label>
            <input id="o-name" className={FIELD} value={owner.name} onChange={(e) => setOwner({ ...owner, name: e.target.value })} autoComplete="off" required />
          </div>
          <div>
            <label htmlFor="o-phone" className={LABEL}>
              Mobile number (to sign in) *
            </label>
            <input id="o-phone" type="tel" inputMode="numeric" autoComplete="off" className={FIELD} value={owner.phone} onChange={(e) => setOwner({ ...owner, phone: e.target.value })} placeholder="10-digit number" required />
            {gym.whatsapp_phone && owner.phone !== gym.whatsapp_phone && (
              <button type="button" className="mt-1.5 text-xs font-semibold text-accent-dim hover:underline" onClick={() => setOwner({ ...owner, phone: gym.whatsapp_phone })}>
                Use the WhatsApp number
              </button>
            )}
          </div>
          <div className="sm:col-span-2">
            <PasswordField id="o-pw" value={owner.password} onChange={(password) => setOwner({ ...owner, password })} />
          </div>
        </div>
      </section>

      <Problem message={error} />
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-navy/[0.06] bg-white/95 px-4 py-3 backdrop-blur pb-safe lg:static lg:border-0 lg:bg-transparent lg:p-0">
        <button type="submit" disabled={busy} className={`${ORANGE} h-12 w-full text-base lg:w-auto`}>
          {busy ? "Adding…" : "Add gym"}
        </button>
      </div>
    </form>
  );
}
