"use client";

import { useState } from "react";
import { CheckCircle2, KeyRound } from "@/components/icons";
import { changePasswordAction } from "@/lib/actions";
import { CARD, SECTION, LABEL, SECONDARY } from "@/lib/look";
import { fmtPhone } from "@/lib/phone";
import { Problem, useRun } from "@/components/dialog";
import { PasswordInput } from "@/components/password-input";
import { InfoTip } from "@/components/info-tip";

/** The signed-in person changes their own password. */
export default function PasswordForm({ name, phone }: { name: string; phone: string }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [done, setDone] = useState(false);
  const { run, busy, error } = useRun();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setDone(false);
    if (await run(() => changePasswordAction(current, next))) {
      setCurrent("");
      setNext("");
      setDone(true);
    }
  }

  return (
    <form onSubmit={submit} className={`${CARD} mt-4 p-4 sm:p-6`}>
      <p className={SECTION}>Your login</p>
      <p className="mt-2 text-[15px] text-slate-600">
        {name} signs in with <b className="text-navy">{fmtPhone(phone)}</b>
      </p>
      {/* Lets the phone's password manager link the new password to this number. */}
      <input type="text" name="username" autoComplete="username" value={phone} readOnly hidden />
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pw-current" className={LABEL}>
            Current password
          </label>
          <PasswordInput id="pw-current" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
        </div>
        <div>
          <div className="flex items-center gap-1"><label htmlFor="pw-next" className={LABEL}>
            New password
          </label><InfoTip about="New password" className="mb-1.5">At least 8 characters. Other phones signed in with your number will be signed out.</InfoTip></div>
          <PasswordInput id="pw-next" autoComplete="new-password" minLength={8} value={next} onChange={(e) => setNext(e.target.value)} required />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy || !current || !next} className={SECONDARY}>
          <KeyRound size={15} /> {busy ? "Changing…" : "Change password"}
        </button>
        {done && (
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-good-bg px-3 py-1.5 text-[14px] font-semibold text-good">
            <CheckCircle2 size={15} /> Password changed
          </span>
        )}
      </div>
      <Problem message={error} />
    </form>
  );
}
