"use client";

import { FIELD, LABEL, choice } from "@/lib/look";
import type { MemberInput } from "@/lib/actions";
import { InfoTip } from "@/components/info-tip";

/** Name, phone and other details: the admission form and "Edit details" share these. */
export function MemberFields({ value, set, phoneNote }: { value: MemberInput; set: (patch: Partial<MemberInput>) => void; phoneNote?: React.ReactNode }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label htmlFor="m-name" className={LABEL}>
          Full name <span className="text-rose-500">*</span>
        </label>
        <input id="m-name" className={FIELD} value={value.name} onChange={(e) => set({ name: e.target.value })} autoComplete="off" placeholder="e.g. Rahul Sharma" />
      </div>
      <div>
        <div className="flex items-center gap-1"><label htmlFor="m-phone" className={LABEL}>
          Mobile number <span className="text-rose-500">*</span>
        </label><InfoTip about="Mobile number" className="mb-1.5">Members are found by this number, and WhatsApp reminders go to it.</InfoTip></div>
        <div className="flex">
          <span className="flex items-center rounded-l-xl border border-r-0 border-line bg-slate-50 px-3 text-sm text-slate-500">+91</span>
          <input
            id="m-phone"
            inputMode="tel"
            className={`${FIELD} rounded-l-none`}
            value={value.phone}
            onChange={(e) => set({ phone: e.target.value.replace(/[^\d\s+-]/g, "").slice(0, 16) })}
            placeholder="98765 43210"
            autoComplete="off"
          />
        </div>
        {phoneNote}
      </div>
      <div>
        <span className={LABEL}>Gender</span>
        <div className="flex gap-1.5" role="radiogroup" aria-label="Gender">
          {(
            [
              ["male", "Male"],
              ["female", "Female"],
              ["other", "Other"],
            ] as const
          ).map(([v, l]) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={value.gender === v}
              onClick={() => set({ gender: value.gender === v ? "" : v })}
              className={`${choice(value.gender === v)} h-11 flex-1`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label htmlFor="m-dob" className={LABEL}>
          Date of birth <span className="font-normal text-slate-500">(optional)</span>
        </label>
        <input id="m-dob" type="date" className={FIELD} value={value.dob} onChange={(e) => set({ dob: e.target.value })} />
      </div>
      <div>
        <label htmlFor="m-joined" className={LABEL}>
          Joining date
        </label>
        <input id="m-joined" type="date" className={FIELD} value={value.joined_on} onChange={(e) => e.target.value && set({ joined_on: e.target.value })} />
      </div>
      <div>
        <label htmlFor="m-emergency" className={LABEL}>
          Emergency contact <span className="font-normal text-slate-500">(optional)</span>
        </label>
        <input id="m-emergency" inputMode="tel" className={FIELD} value={value.emergency_phone} onChange={(e) => set({ emergency_phone: e.target.value.replace(/[^\d\s+-]/g, "").slice(0, 16) })} placeholder="Family member's number" />
      </div>
      <div>
        <label htmlFor="m-address" className={LABEL}>
          Address <span className="font-normal text-slate-500">(optional)</span>
        </label>
        <input id="m-address" className={FIELD} value={value.address} onChange={(e) => set({ address: e.target.value })} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="m-notes" className={LABEL}>
          Notes <span className="font-normal text-slate-500">(optional)</span>
        </label>
        <textarea id="m-notes" rows={2} className={FIELD} value={value.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Goal, injuries, trainer, timing…" />
      </div>
    </div>
  );
}
