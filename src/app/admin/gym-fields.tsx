"use client";

import { FIELD, HINT, LABEL } from "@/lib/look";
import type { GymInput } from "@/lib/admin-actions";

/** The gym's details, used when adding a gym and when editing it. `paidPicks` are one-tap subscription lengths. */
export function GymFields({ v, set, paidPicks }: { v: GymInput; set: (patch: Partial<GymInput>) => void; paidPicks?: { label: string; date: string }[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label htmlFor="g-name" className={LABEL}>
          Gym name *
        </label>
        <input id="g-name" className={FIELD} value={v.name} onChange={(e) => set({ name: e.target.value })} autoComplete="off" required />
      </div>
      <div>
        <label htmlFor="g-wa" className={LABEL}>
          WhatsApp number *
        </label>
        <input id="g-wa" type="tel" inputMode="numeric" autoComplete="off" className={FIELD} value={v.whatsapp_phone} onChange={(e) => set({ whatsapp_phone: e.target.value })} placeholder="10-digit number" required />
        <p className={HINT}>The gym sends reminders from this WhatsApp. Only you can change it.</p>
      </div>
      <div>
        <label htmlFor="g-phone" className={LABEL}>
          Gym phone
        </label>
        <input id="g-phone" type="tel" inputMode="numeric" autoComplete="off" className={FIELD} value={v.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="If different from WhatsApp" />
        <p className={HINT}>Printed on receipts. The owner can change it.</p>
      </div>
      <div>
        <label htmlFor="g-city" className={LABEL}>
          City
        </label>
        <input id="g-city" className={FIELD} value={v.city} onChange={(e) => set({ city: e.target.value })} autoComplete="address-level2" />
      </div>
      <div>
        <label htmlFor="g-paid" className={LABEL}>
          Subscription paid till
        </label>
        {paidPicks && (
          <div className="mb-2 grid grid-cols-4 gap-1.5">
            {paidPicks.map((p) => (
              <button
                key={p.label}
                type="button"
                aria-pressed={v.paid_till === p.date}
                onClick={() => set({ paid_till: p.date })}
                className={`h-10 rounded-xl text-[13px] font-semibold ring-1 ${v.paid_till === p.date ? "bg-navy text-white ring-navy" : "bg-white text-navy/70 ring-navy/10 hover:ring-navy/25"}`}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}
        <input id="g-paid" type="date" className={FIELD} value={v.paid_till} onChange={(e) => set({ paid_till: e.target.value })} />
        <p className={HINT}>Your record only. Nothing is blocked when it passes.</p>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="g-address" className={LABEL}>
          Address
        </label>
        <input id="g-address" className={FIELD} value={v.address} onChange={(e) => set({ address: e.target.value })} autoComplete="street-address" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="g-notes" className={LABEL}>
          Your notes
        </label>
        <textarea id="g-notes" rows={2} className={FIELD} value={v.admin_notes} onChange={(e) => set({ admin_notes: e.target.value })} placeholder="Price agreed, contact person… (only you see this)" />
      </div>
    </div>
  );
}
