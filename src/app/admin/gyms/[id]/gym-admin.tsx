"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, WhatsApp, Pause, Pencil, Phone, Play, Plus, Trash2, UserX } from "@/components/icons";
import {
  addLoginAction,
  deleteGymAction,
  deleteLoginAction,
  extendGymAction,
  resetPasswordAction,
  setGymStatusAction,
  setLoginActiveAction,
  setLoginRoleAction,
  updateGymAction,
  type GymInput,
  type LoginInput,
} from "@/lib/admin-actions";
import { fmtDate } from "@/lib/dates";
import { CARD, DANGER, SECTION, FIELD, LABEL, PRIMARY, SECONDARY, SMALL, WHATSAPP_BIG, choice } from "@/lib/look";
import { makePassword } from "@/lib/login-share";
import { fmtPhone, normalizePhone } from "@/lib/phone";
import { subscription } from "@/lib/subscription";
import { ROLE_LABEL, type Role } from "@/lib/types";
import { waLink } from "@/lib/whatsapp";
import { ConfirmButton, Dialog, DialogButtons, Problem, useRun } from "@/components/dialog";
import { Status } from "@/components/ui";
import { GymFields } from "../../gym-fields";
import { PasswordField } from "../../password-field";
import { ShareLogin } from "../../share-login";
import { InfoTip } from "@/components/info-tip";

type GymLite = GymInput & { id: string; status: "active" | "suspended"; created: string };
type Login = { id: string; name: string; phone: string; role: Role; active: boolean; locked: boolean; lastLogin: string | null };

/** Everything the super admin can change on one gym. */
export default function GymAdmin({ gym, logins, today }: { gym: GymLite; logins: Login[]; today: string }) {
  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <Subscription gym={gym} today={today} />
      <Details gym={gym} />
      <Logins gym={gym} logins={logins} />
      <Danger gym={gym} />
    </div>
  );
}

function Subscription({ gym, today }: { gym: GymLite; today: string }) {
  const { run, busy, error } = useRun();
  const sub = subscription(gym.paid_till || null, today);
  return (
    <section className={`${CARD} p-4 sm:p-5`}>
      <div className="flex items-center gap-1.5"><p className={SECTION}>Subscription</p><InfoTip about="Subscription">When the gym pays you, add the months here. It counts on from the current end date.</InfoTip></div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="font-display text-[21px] font-semibold text-navy">{gym.paid_till ? fmtDate(gym.paid_till) : "No end date"}</span>
        {gym.paid_till && <Status tone={sub.tone}>{sub.due ? sub.label : "Paid"}</Status>}
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {[1, 3, 6, 12].map((m) => (
          <button key={m} type="button" disabled={busy} className={`${SECONDARY} h-11 px-0`} onClick={() => run(() => extendGymAction(gym.id, m))}>
            +{m} mo
          </button>
        ))}
      </div>
      <Problem message={error} />
    </section>
  );
}

function Details({ gym }: { gym: GymLite }) {
  const [editing, setEditing] = useState(false);
  const rows: [string, React.ReactNode][] = [
    ["WhatsApp", gym.whatsapp_phone ? fmtPhone(gym.whatsapp_phone) : "—"],
    ["Gym phone", gym.phone ? fmtPhone(gym.phone) : "Same as WhatsApp"],
    ["City", gym.city || "—"],
    ["Address", gym.address || "—"],
    ["Added", gym.created],
    ["Your notes", gym.admin_notes || "—"],
  ];
  return (
    <section className={`${CARD} p-4 sm:p-5`}>
      <div className="flex items-center justify-between">
        <p className={SECTION}>Gym details</p>
        <button type="button" className={SMALL} onClick={() => setEditing(true)}>
          <Pencil size={13} /> Edit
        </button>
      </div>
      <dl className="mt-3 grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-2 text-[14px]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-slate-500">{k}</dt>
            <dd className="min-w-0 whitespace-pre-line break-words font-medium text-navy">{v}</dd>
          </div>
        ))}
      </dl>
      {gym.whatsapp_phone && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <a href={`tel:+91${gym.phone || gym.whatsapp_phone}`} className={`${SECONDARY} h-11`}>
            <Phone size={15} /> Call gym
          </a>
          <a href={waLink(gym.whatsapp_phone, "")} target="_blank" rel="noopener noreferrer" className={`${WHATSAPP_BIG} h-11`}>
            <WhatsApp size={20} /> WhatsApp
          </a>
        </div>
      )}
      {editing && <EditGym gym={gym} onClose={() => setEditing(false)} />}
    </section>
  );
}

function EditGym({ gym, onClose }: { gym: GymLite; onClose: () => void }) {
  const [v, setV] = useState<GymInput>({
    name: gym.name,
    city: gym.city,
    address: gym.address,
    phone: gym.phone,
    whatsapp_phone: gym.whatsapp_phone,
    paid_till: gym.paid_till,
    admin_notes: gym.admin_notes,
  });
  const { run, busy, error } = useRun();
  return (
    <Dialog
      title="Edit gym"
      wide
      onClose={onClose}
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run(() => updateGymAction(gym.id, v))) onClose();
      }}
      footer={<DialogButtons onClose={onClose} busy={busy} label="Save" />}
    >
      <GymFields v={v} set={(p) => setV((x) => ({ ...x, ...p }))} />
      <Problem message={error} />
    </Dialog>
  );
}

function Logins({ gym, logins }: { gym: GymLite; logins: Login[] }) {
  const [adding, setAdding] = useState(false);
  const [resetting, setResetting] = useState<Login | null>(null);
  const { run, error } = useRun();
  return (
    <section className={`${CARD} p-4 sm:p-5 lg:col-span-2`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5"><p className={SECTION}>Logins <span className="ml-1 font-medium text-slate-500">{logins.length}</span></p><InfoTip about="Logins">They sign in with their mobile number and see only this gym. A manager can&apos;t delete anything, or change settings and plan prices.</InfoTip></div>
        <button type="button" className={SMALL} onClick={() => setAdding(true)}>
          <Plus size={13} /> Add login
        </button>
      </div>
      <ul className="mt-3 divide-y divide-line">
        {logins.map((l) => (
          <li key={l.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-semibold text-navy">
                {l.name}
                <Status tone={l.role === "owner" ? "brand" : "plain"}>{ROLE_LABEL[l.role]}</Status>
                {!l.active && <Status tone="bad">Turned off</Status>}
                {l.locked && <Status tone="warn">Many wrong passwords</Status>}
              </p>
              <p className="text-[14px] text-slate-500">
                <a href={`tel:+91${l.phone}`} className="hover:text-accent-dim">
                  {fmtPhone(l.phone)}
                </a>{" "}
                ({l.lastLogin ? `last sign-in ${l.lastLogin}` : "never signed in"})
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={SMALL} onClick={() => setResetting(l)}>
                <KeyRound size={13} /> New password
              </button>
              <button type="button" className={SMALL} onClick={() => run(() => setLoginRoleAction(l.id, l.role === "owner" ? "manager" : "owner"))}>
                {l.role === "owner" ? "Make manager" : "Make owner"}
              </button>
              <button type="button" className={SMALL} onClick={() => run(() => setLoginActiveAction(l.id, !l.active))}>
                {l.active ? <UserX size={13} /> : <Play size={13} />} {l.active ? "Turn off" : "Turn on"}
              </button>
              {logins.length > 1 && (
                <ConfirmButton label={<><Trash2 size={13} /> Remove</>} question={`Remove ${l.name}'s login?`} confirmLabel="Remove" className={SMALL} onConfirm={() => run(() => deleteLoginAction(l.id)).then(() => undefined)} />
              )}
            </div>
          </li>
        ))}
      </ul>
      <Problem message={error} />
      {adding && <AddLogin gym={gym} onClose={() => setAdding(false)} />}
      {resetting && <ResetPassword gym={gym} login={resetting} onClose={() => setResetting(null)} />}
    </section>
  );
}

function AddLogin({ gym, onClose }: { gym: GymLite; onClose: () => void }) {
  const [v, setV] = useState<LoginInput & { role: Role }>({ name: "", phone: "", password: makePassword(), role: "manager" });
  const [done, setDone] = useState(false);
  const { run, busy, error } = useRun();
  return (
    <Dialog
      title={done ? "Login added" : "Add login"}
      sub={done ? `${v.name} can sign in to ${gym.name} now.` : `Someone else who runs ${gym.name}, e.g. a manager.`}
      onClose={onClose}
      onSubmit={async (e) => {
        e.preventDefault();
        if (done) return onClose();
        if (await run(() => addLoginAction(gym.id, v))) setDone(true);
      }}
      footer={
        done ? (
          <button type="button" onClick={onClose} className={`${PRIMARY} h-11 w-full sm:w-auto`}>
            Done
          </button>
        ) : (
          <DialogButtons onClose={onClose} busy={busy} label="Add login" />
        )
      }
    >
      {done ? (
        <ShareLogin name={v.name} gym={gym.name} phone={normalizePhone(v.phone)} password={v.password} />
      ) : (
        <div className="grid gap-4">
          <div>
            <label htmlFor="l-name" className={LABEL}>
              Name *
            </label>
            <input id="l-name" className={FIELD} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} autoComplete="off" />
          </div>
          <div>
            <label htmlFor="l-phone" className={LABEL}>
              Mobile number (to sign in) *
            </label>
            <input id="l-phone" type="tel" inputMode="numeric" className={FIELD} value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} autoComplete="off" />
          </div>
          <div>
            <div className="flex items-center gap-1"><span className={LABEL}>They are</span><InfoTip about="Owner or manager" className="mb-1.5">An owner can do everything in this gym. A manager can&apos;t delete anything, or change settings and plan prices.</InfoTip></div>
            <div className="flex gap-1.5">
              {(["manager", "owner"] as const).map((r) => (
                <button key={r} type="button" aria-pressed={v.role === r} onClick={() => setV({ ...v, role: r })} className={`${choice(v.role === r)} h-10 flex-1`}>
                  {ROLE_LABEL[r]}
                </button>
              ))}
            </div>
          </div>
          <PasswordField id="l-pw" value={v.password} onChange={(password) => setV({ ...v, password })} />
        </div>
      )}
      <Problem message={error} />
    </Dialog>
  );
}

function ResetPassword({ gym, login, onClose }: { gym: GymLite; login: Login; onClose: () => void }) {
  const [password, setPassword] = useState(makePassword());
  const [done, setDone] = useState(false);
  const { run, busy, error } = useRun();
  return (
    <Dialog
      title={done ? "Password changed" : "New password"}
      sub={done ? `${login.name} is signed out everywhere. Send the new password.` : `For ${login.name} (${fmtPhone(login.phone)}). They will be signed out on every phone.`}
      onClose={onClose}
      onSubmit={async (e) => {
        e.preventDefault();
        if (done) return onClose();
        if (await run(() => resetPasswordAction(login.id, password))) setDone(true);
      }}
      footer={
        done ? (
          <button type="button" onClick={onClose} className={`${PRIMARY} h-11 w-full sm:w-auto`}>
            Done
          </button>
        ) : (
          <DialogButtons onClose={onClose} busy={busy} label="Set password" />
        )
      }
    >
      {done ? <ShareLogin name={login.name} gym={gym.name} phone={login.phone} password={password} /> : <PasswordField id="r-pw" value={password} onChange={setPassword} />}
      <Problem message={error} />
    </Dialog>
  );
}

function Danger({ gym }: { gym: GymLite }) {
  const [deleting, setDeleting] = useState(false);
  const { run, error } = useRun();
  const paused = gym.status === "suspended";
  return (
    <section className={`${CARD} p-4 sm:p-5 lg:col-span-2`}>
      <p className={SECTION}>Pause or delete</p>
      <p className="mt-1 text-[15px] text-slate-600">
        {paused
          ? "This gym is paused: its logins can't sign in. All its data is kept."
          : "Pausing stops this gym's logins from signing in (for example, when they stop paying). Nothing is deleted."}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {paused ? (
          <button type="button" className={`${SECONDARY} h-11`} onClick={() => run(() => setGymStatusAction(gym.id, "active"))}>
            <Play size={15} /> Turn gym back on
          </button>
        ) : (
          <ConfirmButton
            label={<><Pause size={15} /> Pause gym</>}
            question={`Pause ${gym.name}? Its logins are signed out.`}
            confirmLabel="Pause"
            className={`${SECONDARY} h-11`}
            onConfirm={() => run(() => setGymStatusAction(gym.id, "suspended")).then(() => undefined)}
          />
        )}
        <button type="button" className={`${SECONDARY} h-11 text-rose-700`} onClick={() => setDeleting(true)}>
          <Trash2 size={15} /> Delete gym
        </button>
      </div>
      <Problem message={error} />
      {deleting && <DeleteGym gym={gym} onClose={() => setDeleting(false)} />}
    </section>
  );
}

function DeleteGym({ gym, onClose }: { gym: GymLite; onClose: () => void }) {
  const [typed, setTyped] = useState("");
  const { run, busy, error } = useRun();
  const router = useRouter();
  return (
    <Dialog
      title="Delete gym?"
      sub="This cannot be undone."
      onClose={onClose}
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run(() => deleteGymAction(gym.id, typed))) router.push("/admin");
      }}
      footer={
        <>
          <button type="button" className={SECONDARY} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={busy || typed.trim() !== gym.name} className={DANGER}>
            {busy ? "Deleting…" : "Delete for ever"}
          </button>
        </>
      }
    >
      <p className="text-[15px] text-slate-600">
        All of <b>{gym.name}</b>&apos;s members, payments, photos, plans and logins will be deleted for ever. To only stop them using it, pause the gym instead.
      </p>
      <label htmlFor="d-name" className={`${LABEL} mt-4`}>
        Type <span className="select-all font-mono">{gym.name}</span> to confirm
      </label>
      <input id="d-name" className={FIELD} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
      <Problem message={error} />
    </Dialog>
  );
}
