"use client";

import Link from "next/link";
import { useState } from "react";
import { ConfirmButton, Dialog, DialogButtons, Problem, useRun } from "@/components/dialog";
import { Pencil, Phone, Plus, Trash2, Undo2, UserPlus, WhatsApp } from "@/components/icons";
import { OwnerOnly } from "@/components/owner-only";
import { Empty, Status } from "@/components/ui";
import { deleteEnquiryAction, saveEnquiryAction, updateEnquiryAction, type EnquiryInput } from "@/lib/actions";
import { addDays, fmtDate, fmtShort, istDate } from "@/lib/dates";
import { CARD, CTA, FIELD, LABEL, ROW_RENEW, SMALL, TABS, WHATSAPP, choice, tab } from "@/lib/look";
import { fmtPhone } from "@/lib/phone";
import type { Enquiry } from "@/lib/types";

interface Row {
  e: Enquiry;
  memberId: string | null;
  href: string;
}

const isDue = (e: Enquiry, today: string) => e.status === "open" && (!e.follow_up_on || e.follow_up_on <= today);

export default function EnquiriesView({ rows, today }: { rows: Row[]; today: string }) {
  const lists = [
    { key: "due", label: "Call today", test: (r: Row) => isDue(r.e, today) },
    { key: "open", label: "All open", test: (r: Row) => r.e.status === "open" },
    { key: "joined", label: "Joined", test: (r: Row) => r.e.status === "joined" },
    { key: "lost", label: "Not interested", test: (r: Row) => r.e.status === "lost" },
  ];
  const [show, setShow] = useState(rows.some(lists[0]!.test) ? "due" : "open");
  const [editing, setEditing] = useState<Enquiry | "new" | null>(null);
  const shown = rows.filter(lists.find((l) => l.key === show)!.test).sort((a, b) => (a.e.follow_up_on ?? "").localeCompare(b.e.follow_up_on ?? "") || b.e.created_at.localeCompare(a.e.created_at));

  return (
    <>
      <div className="mb-3 flex sm:justify-end">
        <button type="button" className={`${CTA} w-full sm:w-auto`} onClick={() => setEditing("new")}>
          <Plus size={16} /> Add enquiry
        </button>
      </div>
      <div className={TABS}>
        {lists.map((l) => (
          <button key={l.key} type="button" aria-pressed={show === l.key} onClick={() => setShow(l.key)} className={tab(show === l.key)}>
            {l.label} <span className="font-normal text-slate-500">{rows.filter(l.test).length}</span>
          </button>
        ))}
      </div>
      <section className={`${CARD} overflow-hidden`}>
        {shown.length === 0 ? (
          <Empty
            art={show === "due" && rows.length ? "done" : "messages"}
            title={rows.length === 0 ? "No enquiries yet" : show === "due" ? "Nobody to call today" : "Nobody in this list"}
            sub={rows.length === 0 ? "When someone asks about joining, add their name and number, and the day to call them." : undefined}
          />
        ) : (
          <ul>
            {shown.map((r) => (
              <EnquiryRow key={r.e.id} r={r} today={today} onEdit={() => setEditing(r.e)} />
            ))}
          </ul>
        )}
      </section>
      {editing && <EnquiryDialog e={editing === "new" ? null : editing} today={today} onClose={() => setEditing(null)} />}
    </>
  );
}

function EnquiryRow({ r: { e, memberId, href }, today, onEdit }: { r: Row; today: string; onEdit: () => void }) {
  const { run, busy, error } = useRun();
  const due = isDue(e, today);
  return (
    <li className="border-b border-line px-4 py-3.5 last:border-b-0 sm:px-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-semibold text-slate-900">{e.name}</div>
          <a href={`tel:+91${e.phone}`} className="inline-flex items-center gap-1 text-[13px] text-slate-600 hover:text-accent-dim">
            <Phone size={13} /> {fmtPhone(e.phone)}
          </a>
          {e.note && <p className="mt-1 whitespace-pre-line text-[14px] text-slate-700">{e.note}</p>}
        </div>
        <div className="shrink-0 text-right">
          {e.status === "open" ? (
            <Status tone={due ? "warn" : "plain"}>{!e.follow_up_on || e.follow_up_on === today ? "call today" : e.follow_up_on < today ? `call was due ${fmtShort(e.follow_up_on)}` : `call ${fmtShort(e.follow_up_on)}`}</Status>
          ) : (
            <Status tone={e.status === "joined" ? "good" : "plain"}>{e.status === "joined" ? "Joined" : "Not interested"}</Status>
          )}
          <div className="mt-0.5 text-[13px] text-slate-600">asked {fmtDate(istDate(e.created_at))}</div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {e.status === "open" && (
          <>
            <a href={href} target="_blank" rel="noopener noreferrer" className={WHATSAPP}>
              <WhatsApp size={14} /> Message
            </a>
            <Link href={`/members/new?enquiry=${e.id}`} className={ROW_RENEW}>
              <UserPlus size={14} /> Admit
            </Link>
            <button type="button" className={SMALL} onClick={onEdit} aria-label={`Call ${e.name} later or edit`}>
              <Pencil size={13} /> Call later
            </button>
          </>
        )}
        {e.status === "lost" && (
          <button type="button" disabled={busy} className={SMALL} onClick={() => run(() => updateEnquiryAction(e.id, { status: "open" }))}>
            <Undo2 size={13} /> Open again
          </button>
        )}
        {e.status === "joined" && memberId && (
          <Link href={`/members/${memberId}`} className={SMALL}>
            Open member
          </Link>
        )}
        <OwnerOnly>
          {e.status !== "open" && (
            <ConfirmButton className={`${SMALL} text-rose-700`} label={<Trash2 size={13} aria-label={`Delete ${e.name}`} />} question="Delete this enquiry?" onConfirm={() => run(() => deleteEnquiryAction(e.id)).then(() => undefined)} />
          )}
        </OwnerOnly>
      </div>
      <Problem message={error} />
    </li>
  );
}

function EnquiryDialog({ e, today, onClose }: { e: Enquiry | null; today: string; onClose: () => void }) {
  const [v, setV] = useState<EnquiryInput>(e ? { name: e.name, phone: e.phone, note: e.note, follow_up_on: e.follow_up_on ?? "" } : { name: "", phone: "", note: "", follow_up_on: addDays(today, 1) });
  const { run, busy, error } = useRun();
  return (
    <Dialog
      title={e ? "Edit enquiry" : "Add enquiry"}
      onClose={onClose}
      onSubmit={async (ev) => {
        ev.preventDefault();
        if (await run(() => saveEnquiryAction(e?.id ?? null, v))) onClose();
      }}
      footer={<DialogButtons onClose={onClose} busy={busy} label="Save enquiry" />}
    >
      <div className="grid gap-4">
        <div>
          <label htmlFor="q-name" className={LABEL}>
            Name
          </label>
          <input id="q-name" className={FIELD} value={v.name} onChange={(ev) => setV({ ...v, name: ev.target.value })} autoComplete="off" />
        </div>
        <div>
          <label htmlFor="q-phone" className={LABEL}>
            Mobile number
          </label>
          <input id="q-phone" type="tel" inputMode="numeric" className={FIELD} value={v.phone} onChange={(ev) => setV({ ...v, phone: ev.target.value })} autoComplete="off" placeholder="10-digit number" />
        </div>
        <div>
          <label htmlFor="q-date" className={LABEL}>
            Call again on
          </label>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {[
              { l: "Today", d: 0 },
              { l: "Tomorrow", d: 1 },
              { l: "3 days", d: 3 },
              { l: "1 week", d: 7 },
            ].map((x) => (
              <button key={x.l} type="button" aria-pressed={v.follow_up_on === addDays(today, x.d)} onClick={() => setV({ ...v, follow_up_on: addDays(today, x.d) })} className={`${choice(v.follow_up_on === addDays(today, x.d))} h-9 px-3.5`}>
                {x.l}
              </button>
            ))}
          </div>
          <input id="q-date" type="date" className={FIELD} value={v.follow_up_on} onChange={(ev) => setV({ ...v, follow_up_on: ev.target.value })} />
        </div>
        <div>
          <label htmlFor="q-note" className={LABEL}>
            Note <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <textarea id="q-note" rows={2} className={FIELD} value={v.note} onChange={(ev) => setV({ ...v, note: ev.target.value })} placeholder="Asked for 3 months, evening batch" />
        </div>
        {e && (
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            <button
              type="button"
              disabled={busy}
              className={SMALL}
              onClick={async () => {
                if (await run(() => updateEnquiryAction(e.id, { status: "lost" }))) onClose();
              }}
            >
              Not interested
            </button>
            <OwnerOnly>
              <ConfirmButton
                className={`${SMALL} text-rose-700`}
                label={
                  <>
                    <Trash2 size={13} /> Delete
                  </>
                }
                question="Delete this enquiry?"
                onConfirm={async () => {
                  if (await run(() => deleteEnquiryAction(e.id))) onClose();
                }}
              />
            </OwnerOnly>
          </div>
        )}
      </div>
      <Problem message={error} />
    </Dialog>
  );
}
