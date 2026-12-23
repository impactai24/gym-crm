"use client";

import { RefreshCw } from "@/components/icons";
import { FIELD, HINT, LABEL } from "@/lib/look";
import { makePassword } from "@/lib/login-share";

/** Password box with a "New" button; shown as plain text because the super admin passes it on. */
export function PasswordField({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        Password *
      </label>
      <div className="flex gap-2">
        <input id={id} className={`${FIELD} font-mono`} value={value} onChange={(e) => onChange(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} minLength={8} required />
        <button type="button" onClick={() => onChange(makePassword())} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 text-[13px] font-semibold text-navy border border-line hover:ring-navy/25">
          <RefreshCw size={14} /> New
        </button>
      </div>
      <p className={HINT}>At least 8 characters. They can change it after signing in.</p>
    </div>
  );
}
