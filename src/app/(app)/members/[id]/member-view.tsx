"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { WhatsApp, Pencil, Phone, Receipt, Trash2, UserMinus, UserRound, Undo2 } from "@/components/icons";
import {
  deleteMemberAction,
  deleteMembershipAction,
  deletePaymentAction,
  removePhotoAction,
  resumePlanAction,
  setLeftAction,
  updateMemberAction,
  updateMembershipAction,
  uploadPhotoAction,
  type MemberInput,
} from "@/lib/actions";
import type { MemberSummary, MembershipView } from "@/lib/data";
import { diffDays, extraDays, fmtDate, fmtDateTime, istDate, monthStart, prevMonthRange } from "@/lib/dates";
import { CARD, SECTION, FIELD, LABEL, SMALL } from "@/lib/look";
import { inr, toRupees } from "@/lib/money";
import { fmtPhone } from "@/lib/phone";
import { STATUS_TONE, statusText } from "@/lib/status";
import { payModeLabel, type Payment, type Plan, type PlanChange, type Reminder } from "@/lib/types";
import { CollectButton, RenewButton, WhatsAppButton, type DueLite, type LatestLite } from "@/components/actions-ui";
import { ChangePlanButton } from "@/components/change-plan";
import { CheckInButton } from "@/components/check-in";
import { VisitCalendar } from "@/components/visit-calendar";
import { PlanBar } from "@/components/art";
import { ConfirmButton, Dialog, DialogButtons, Problem, useRun } from "@/components/dialog";
import { MemberFields } from "@/components/member-fields";
import { OwnerOnly } from "@/components/owner-only";
import { PhotoPicker, compressImage } from "@/components/photo-picker";
import { Avatar, Status, PriceLine, SendFrom } from "@/components/ui";

const REMINDER_LABEL: Record<Reminder["kind"], string> = {
  expiring: "Renewal reminder",
  expired: "Plan ended message",
  dues: "Fees due reminder",
  receipt: "Receipt sent",
  absent: "Not coming message",
  birthday: "Birthday wish",
};

export default function MemberView({
  s,
  plans,
  today,
  payments,
  reminders,
  latest,
  dues,
  renewal,
  duesHref,
  sendFrom,
  changes,
  visitDays,
}: {
  s: MemberSummary;
  plans: Plan[];
  today: string;
  payments: Payment[];
  reminders: Reminder[];
  latest: LatestLite | null;
  dues: DueLite[];
  renewal: { kind: "expiring" | "expired"; href: string } | null;
  duesHref: string | null;
  /** The gym's WhatsApp number, shown next to the message buttons. */
  sendFrom: string;
  /** Days added or cut, pauses and moves to another plan. */
  changes: PlanChange[];
  /** The days they came; null when the gym does not mark attendance. */
  visitDays: string[] | null;
}) {
  const m = s.member;
  const router = useRouter();
  const { run, error } = useRun();
  const [editing, setEditing] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const discountTotal = s.memberships.reduce((n, x) => n + x.discount, 0);
  const age = m.dob ? Math.floor(diffDays(m.dob, today) / 365.25) : null;
  // The plan running today: its progress is drawn as a bar.
  const running = s.status === "left" ? undefined : s.memberships.find((x) => x.start_date <= today && x.end_date >= today);
  // Days are added to or cut from the plan running today; with none running, the last one.
  const target = s.status === "left" ? null : running ?? s.latest;
  const moved = changes.filter((c) => c.membership_id === target?.id && c.kind !== "switch").reduce((n, c) => n + c.days, 0);
  const came = new Set(visitDays ?? []);
  const lite = { id: m.id, name: m.name, phone: m.phone };

  return (
    <>
      <section className={`${CARD} p-4 sm:p-6`}>
        <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <button type="button" onClick={() => setPhotoOpen(true)} className="group relative shrink-0 rounded-full" aria-label="Change photo">
              <Avatar member={m} size={84} />
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-navy/50 text-[13px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">Change</span>
            </button>
            <div className="min-w-0">
              <h1 className="break-words font-display text-[26px] font-semibold leading-[1.1] text-ink sm:text-[30px]">{m.name}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-slate-600">
                <a href={`tel:+91${m.phone}`} className="inline-flex items-center gap-1 font-medium hover:text-accent-dim">
                  <Phone size={13} /> {fmtPhone(m.phone)}
                </a>
                <a href={`https://wa.me/91${m.phone}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-slate-700 hover:underline">
                  <WhatsApp size={13} /> Chat
                </a>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Status tone={STATUS_TONE[s.status]}>{statusText(s.status, s.daysLeft)}</Status>
                {s.pause && <Status tone="brand">Paused till {fmtDate(s.pause.to_date)}</Status>}
                {s.status === "left" && m.left_on && <span className="text-[14px] text-slate-500">since {fmtDate(m.left_on)}</span>}
              </div>
            </div>
          </div>
          {/* Phone: the buttons share the width evenly. */}
          <div className="flex flex-wrap gap-2 [&>a]:flex-1 [&>button]:flex-1 sm:[&>a]:flex-none sm:[&>button]:flex-none xl:max-w-[420px] xl:justify-end">
            {renewal && (
              <WhatsAppButton
                big
                href={renewal.href}
                memberId={m.id}
                membershipId={latest?.id ?? null}
                kind={renewal.kind}
                label={renewal.kind === "expired" ? "Send 'plan ended'" : "Send reminder"}
                sentLabel="Sent"
              />
            )}
            {duesHref && <WhatsAppButton big href={duesHref} memberId={m.id} membershipId={null} kind="dues" label="Fees reminder" sentLabel="Sent" />}
            <CollectButton member={lite} dues={dues} today={today} small={false} />
            <RenewButton member={lite} latest={latest} oldDue={s.due} plans={plans} today={today} small={false} label={s.latest ? "Renew" : "Add plan"} />
            {target && (
              <ChangePlanButton
                target={{
                  id: target.id,
                  plan_id: target.plan_id,
                  plan_name: target.plan_name,
                  start_date: target.start_date,
                  end_date: target.end_date,
                  admission_fee: target.admission_fee,
                  paid: target.paid,
                  moved,
                  extra: extraDays(target, plans.find((p) => p.id === target.plan_id), moved),
                }}
                plans={plans}
                today={today}
                pause={s.pause}
              />
            )}
            {visitDays && s.status !== "left" && <CheckInButton big memberId={m.id} name={m.name} day={today} came={s.cameToday} />}
            {(renewal || duesHref) && <SendFrom phone={sendFrom} className="w-full xl:text-right" />}
          </div>
        </div>

        {running && (
          <div className="mt-5">
            <PlanBar start={running.start_date} end={running.end_date} today={today} colour={s.status === "expiring" ? "yellow" : "green"} />
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-line pt-4 sm:grid-cols-4">
          <Fact label="Valid till" value={s.latest ? fmtDate(s.latest.end_date) : "—"} />
          <Fact label="Total paid" value={inr(s.paidTotal)} />
          <Fact label="Fees due" value={inr(s.due)} tone={s.due > 0 ? "text-amber-700" : undefined} />
          <Fact label="Discount given" value={inr(discountTotal)} tone={discountTotal > 0 ? "text-good" : undefined} />
        </div>

        <dl className="mt-5 grid gap-x-6 gap-y-2 border-t border-line pt-4 text-[15px] sm:grid-cols-2">
          <Detail label="Member since" value={fmtDate(m.joined_on)} />
          <Detail label="Gender / age" value={[m.gender ? m.gender[0]!.toUpperCase() + m.gender.slice(1) : "", age !== null ? `${age} years` : ""].filter(Boolean).join(", ") || "—"} />
          <Detail label="Emergency contact" value={m.emergency_phone ? fmtPhone(m.emergency_phone) : "—"} />
          <Detail label="Address" value={m.address || "—"} />
          {m.notes && <Detail label="Notes" value={m.notes} wide />}
        </dl>

        <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
          <button type="button" className={SMALL} onClick={() => setEditing(true)}>
            <Pencil size={13} /> Edit details
          </button>
          {s.status === "left" ? (
            <button type="button" className={SMALL} onClick={() => run(() => setLeftAction(m.id, false))}>
              <Undo2 size={13} /> Mark as back in gym
            </button>
          ) : (
            <ConfirmButton
              className={SMALL}
              label={
                <>
                  <UserMinus size={13} /> Left the gym
                </>
              }
              question="Stop reminders for this member?"
              confirmLabel="Yes, mark as left"
              onConfirm={() => run(() => setLeftAction(m.id, true)).then(() => undefined)}
            />
          )}
          <OwnerOnly>
            <ConfirmButton
              className={`${SMALL} text-rose-700`}
              label={
                <>
                  <Trash2 size={13} /> Delete member
                </>
              }
              question="Delete this member with all plans and payments? This cannot be undone."
              onConfirm={async () => {
                const ok = await run(() => deleteMemberAction(m.id));
                if (ok) router.push("/members");
              }}
            />
          </OwnerOnly>
        </div>
        <Problem message={error} />
      </section>

      <h2 className={`${SECTION} mb-3 mt-7`}>Plans &amp; payments</h2>
      {s.memberships.length === 0 ? (
        <p className={`${CARD} px-5 py-8 text-center text-sm text-slate-500`}>No plan yet. Use “Add plan” above.</p>
      ) : (
        <div className="space-y-3">
          {s.memberships.map((ms) => (
            <MembershipCard key={ms.id} ms={ms} today={today} payments={payments.filter((p) => p.membership_id === ms.id)} changes={changes.filter((c) => c.membership_id === ms.id)} />
          ))}
        </div>
      )}

      {visitDays && (
        <>
          <h2 className={`${SECTION} mb-3 mt-7`}>Attendance</h2>
          <section className={`${CARD} grid gap-6 p-4 sm:grid-cols-2 sm:p-6`}>
            <VisitCalendar month={today} days={came} today={today} />
            <VisitCalendar month={prevMonthRange(monthStart(today)).from} days={came} today={today} />
          </section>
        </>
      )}

      <h2 className={`${SECTION} mb-3 mt-7`}>WhatsApp messages sent</h2>
      <section className={`${CARD} overflow-hidden`}>
        {reminders.length === 0 ? (
          <p className="px-5 py-6 text-center text-sm text-slate-500">None yet.</p>
        ) : (
          <ul>
            {reminders.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5 sm:px-5 text-[14px] last:border-b-0">
                <span className="flex items-center gap-2 text-slate-700">
                  <WhatsApp size={14} className="text-slate-700" /> {REMINDER_LABEL[r.kind]}
                </span>
                <span className="text-[14px] text-slate-500">{fmtDateTime(r.sent_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {editing && <EditMemberDialog s={s} onClose={() => setEditing(false)} />}
      {photoOpen && <PhotoDialog memberId={m.id} hasPhoto={Boolean(m.photo_path)} onClose={() => setPhotoOpen(false)} member={m} />}
    </>
  );
}

function Fact({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[14px] font-medium text-slate-600">{label}</div>
      <div className={`font-display text-[20px] font-semibold leading-tight ${tone ?? "text-navy"}`}>{value}</div>
    </div>
  );
}

function Detail({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={`flex gap-3 ${wide ? "sm:col-span-2" : ""}`}>
      <dt className="w-36 shrink-0 text-slate-500">{label}</dt>
      <dd className="min-w-0 whitespace-pre-line text-slate-800">{value}</dd>
    </div>
  );
}

/** "7 days added", "Paused 23 Dec to 29 Dec"... */
function changeText(c: PlanChange) {
  const n = Math.abs(c.days);
  const days = `${n} day${n === 1 ? "" : "s"}`;
  if (c.kind === "pause") return `Paused ${fmtDate(c.from_date)} to ${fmtDate(c.to_date)}, ${days} added`;
  if (c.kind === "switch") return "Moved to another plan";
  return c.kind === "add" ? `${days} added` : `${days} cut`;
}

function MembershipCard({ ms, payments, today, changes }: { ms: MembershipView; payments: Payment[]; today: string; changes: PlanChange[] }) {
  const [editing, setEditing] = useState(false);
  const { run, busy, error } = useRun();
  const current = ms.start_date <= today && ms.end_date >= today;
  const upcoming = ms.start_date > today;
  return (
    <section className={`${CARD} overflow-hidden`}>
      <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:px-5 sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-[18px] font-semibold leading-tight text-navy">{ms.plan_name}</span>
            <span className="text-slate-600">{ms.kind === "new" ? "Admission" : "Renewal"}</span>
            {current && <Status tone="good">Current</Status>}
            {upcoming && <Status tone="warn">Starts {fmtDate(ms.start_date)}</Status>}
          </div>
          <div className="mt-1 text-[15px] text-slate-600">
            {fmtDate(ms.start_date)} to {fmtDate(ms.end_date)} <span className="text-slate-500">({diffDays(ms.start_date, ms.end_date) + 1} days)</span>
          </div>
          <div className="mt-1.5 text-[14px]">
            <PriceLine list={ms.list_price} final={ms.final_price} />
            {ms.admission_fee > 0 && <span className="ml-2 text-[14px] text-slate-500">+ {inr(ms.admission_fee)} admission fee</span>}
          </div>
          {ms.notes && <div className="mt-1 text-[14px] italic text-slate-500">“{ms.notes}”</div>}
        </div>
        <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
          <div className="text-[14px]">
            <span className="text-slate-500">Paid </span>
            <b className="text-good">{inr(ms.paid)}</b>
            {ms.due > 0 && (
              <>
                <span className="text-slate-500">, due </span>
                <b className="text-amber-700">{inr(ms.due)}</b>
              </>
            )}
          </div>
          <div className="flex gap-2">
            <button type="button" className={SMALL} onClick={() => setEditing(true)}>
              <Pencil size={13} /> Edit
            </button>
            <OwnerOnly>
              <ConfirmButton
                className={`${SMALL} text-rose-700`}
                label={<Trash2 size={13} aria-label="Delete plan" />}
                question={payments.length ? `Delete this plan and its ${payments.length} payment(s)?` : "Delete this plan?"}
                onConfirm={() => run(() => deleteMembershipAction(ms.id)).then(() => undefined)}
              />
            </OwnerOnly>
          </div>
        </div>
      </div>
      {changes.length > 0 && (
        <ul className="border-t border-line px-4 py-2.5 text-[14px] text-slate-600 sm:px-5">
          {changes.map((c) => (
            <li key={c.id} className="py-0.5">
              <b className="font-semibold text-navy">{changeText(c)}</b> on {fmtDate(istDate(c.created_at))}
              {c.note && ` (${c.note})`}. Valid till went from {fmtDate(c.old_end)} to {fmtDate(c.new_end)}.
              {c.kind === "pause" && c.from_date! > today && (
                <button type="button" disabled={busy} className="ml-2 font-semibold text-accent-dim hover:underline disabled:opacity-60 [@media(pointer:coarse)]:py-2" onClick={() => run(() => resumePlanAction(c.id))}>
                  Cancel pause
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {payments.length > 0 && (
        <ul className="border-t border-line bg-slate-50">
          {payments.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5 sm:px-5 text-[14px] last:border-b-0">
              <span className="text-slate-700">
                <b className="text-good">{inr(p.amount)}</b> {payModeLabel(p.mode)}, {fmtDate(p.paid_on)}
                {p.note && <span className="text-slate-500"> ({p.note})</span>}
              </span>
              <span className="flex items-center gap-2">
                <Link href={`/receipt/${p.id}`} className="inline-flex items-center gap-1 text-[14px] font-semibold text-accent-dim hover:underline [@media(pointer:coarse)]:min-h-10">
                  <Receipt size={13} /> Receipt #{p.receipt_no}
                </Link>
                <OwnerOnly>
                  <ConfirmButton
                    className="inline-flex size-7 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 [@media(pointer:coarse)]:size-10"
                    label={<Trash2 size={14} aria-label="Delete payment" />}
                    question="Delete this payment?"
                    onConfirm={() => run(() => deletePaymentAction(p.id)).then(() => undefined)}
                  />
                </OwnerOnly>
              </span>
            </li>
          ))}
        </ul>
      )}
      {error && <div className="px-5 pb-4"><Problem message={error} /></div>}
      {editing && <EditMembershipDialog ms={ms} onClose={() => setEditing(false)} />}
    </section>
  );
}

function EditMembershipDialog({ ms, onClose }: { ms: MembershipView; onClose: () => void }) {
  const [v, setV] = useState({ start_date: ms.start_date, end_date: ms.end_date, final_price: String(ms.final_price), admission_fee: String(ms.admission_fee), notes: ms.notes });
  const { run, busy, error } = useRun();
  const final = toRupees(v.final_price);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (await run(() => updateMembershipAction(ms.id, v))) onClose();
  }
  return (
    <Dialog title="Edit plan" sub={ms.plan_name} onClose={onClose} onSubmit={submit} footer={<DialogButtons onClose={onClose} busy={busy} label="Save" />}>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="e-start" className={LABEL}>
            Start date
          </label>
          <input id="e-start" type="date" className={FIELD} value={v.start_date} onChange={(e) => e.target.value && setV({ ...v, start_date: e.target.value })} />
        </div>
        <div>
          <label htmlFor="e-end" className={LABEL}>
            Valid till
          </label>
          <input id="e-end" type="date" className={FIELD} value={v.end_date} onChange={(e) => e.target.value && setV({ ...v, end_date: e.target.value })} />
        </div>
        <div>
          <span className={LABEL}>Normal price</span>
          <div className={`${FIELD} flex items-center bg-slate-50 text-slate-500`}>{inr(ms.list_price)}</div>
        </div>
        <div>
          <label htmlFor="e-final" className={LABEL}>
            Final price
          </label>
          <input id="e-final" inputMode="numeric" className={FIELD} value={v.final_price} onChange={(e) => setV({ ...v, final_price: e.target.value.replace(/[^\d]/g, "") })} />
        </div>
        <p className="col-span-2 -mt-1 text-[14px] text-slate-500">
          {!Number.isNaN(final) && final < ms.list_price ? <span className="font-semibold text-good">Discount {inr(ms.list_price - final)}</span> : "No discount"}
        </p>
        <div>
          <label htmlFor="e-fee" className={LABEL}>
            Admission fee
          </label>
          <input id="e-fee" inputMode="numeric" className={FIELD} value={v.admission_fee} onChange={(e) => setV({ ...v, admission_fee: e.target.value.replace(/[^\d]/g, "") })} />
        </div>
        <div>
          <label htmlFor="e-notes" className={LABEL}>
            Note
          </label>
          <input id="e-notes" className={FIELD} value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} />
        </div>
      </div>
      <Problem message={error} />
    </Dialog>
  );
}

function EditMemberDialog({ s, onClose }: { s: MemberSummary; onClose: () => void }) {
  const m = s.member;
  const [v, setV] = useState<MemberInput>({
    name: m.name,
    phone: m.phone,
    gender: m.gender,
    dob: m.dob ?? "",
    address: m.address,
    emergency_phone: m.emergency_phone,
    notes: m.notes,
    joined_on: m.joined_on,
  });
  const { run, busy, error } = useRun();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (await run(() => updateMemberAction(m.id, v))) onClose();
  }
  return (
    <Dialog wide title="Edit details" onClose={onClose} onSubmit={submit} footer={<DialogButtons onClose={onClose} busy={busy} label="Save" />}>
      <MemberFields value={v} set={(p) => setV((x) => ({ ...x, ...p }))} />
      <Problem message={error} />
    </Dialog>
  );
}

function PhotoDialog({ memberId, hasPhoto, onClose, member }: { memberId: string; hasPhoto: boolean; onClose: () => void; member: MemberSummary["member"] }) {
  const { run, busy, error, setError } = useRun();
  const [preview, setPreview] = useState<string | null>(hasPhoto ? `/api/photo/${memberId}?v=${encodeURIComponent(member.photo_path ?? "")}` : null);
  async function pick(file: File) {
    try {
      const small = await compressImage(file);
      setPreview(URL.createObjectURL(small));
      const fd = new FormData();
      fd.set("photo", small);
      if (await run(() => uploadPhotoAction(memberId, fd))) onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not use this picture.");
    }
  }
  return (
    <Dialog title="Member photo" onClose={onClose}>
      <PhotoPicker preview={preview} onPick={pick} busy={busy} />
      {busy && <p className="mt-3 text-sm text-slate-500">Uploading…</p>}
      {hasPhoto && (
        <button
          type="button"
          disabled={busy}
          className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-rose-700 hover:underline"
          onClick={async () => {
            if (await run(() => removePhotoAction(memberId))) onClose();
          }}
        >
          <UserRound size={13} /> Remove photo
        </button>
      )}
      <Problem message={error} />
    </Dialog>
  );
}

