"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { UserPlus } from "@/components/icons";
import { createAdmissionAction, findByPhoneAction, type MemberInput } from "@/lib/actions";
import { CARD, SECTION, HINT, CTA, PLAIN } from "@/lib/look";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import type { Plan } from "@/lib/types";
import { Problem } from "@/components/dialog";
import { MemberFields } from "@/components/member-fields";
import { MembershipFields, initialMsForm, msInputs, useMsForm } from "@/components/membership-fields";
import { PhotoPicker, compressImage } from "@/components/photo-picker";

export default function AdmissionForm({ plans, today, from }: { plans: Plan[]; today: string; from?: { name: string; phone: string; notes: string } }) {
  const router = useRouter();
  const [member, setMember] = useState<MemberInput>({ name: "", phone: "", gender: "", dob: "", address: "", emergency_phone: "", notes: "", joined_on: today, ...from });
  const { form, set } = useMsForm(plans, initialMsForm(plans, { start: today, today }));
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [existing, setExisting] = useState<{ id: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function setM(patch: Partial<MemberInput>) {
    setMember((m) => ({ ...m, ...patch }));
    if (patch.phone !== undefined) {
      const p = normalizePhone(patch.phone);
      setExisting(isValidPhone(p) ? await findByPhoneAction(p) : null);
    }
  }

  async function pickPhoto(file: File) {
    setError("");
    try {
      const small = await compressImage(file);
      setPhoto(small);
      if (preview) URL.revokeObjectURL(preview);
      setPreview(URL.createObjectURL(small));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not use this picture.");
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const fd = new FormData();
    fd.set("data", JSON.stringify({ member, ...msInputs(form) }));
    if (photo) fd.set("photo", photo);
    try {
      const res = await createAdmissionAction(fd);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const params = new URLSearchParams({ joined: "1" });
      if (res.paymentId) params.set("payment", res.paymentId);
      if ("photoError" in res && res.photoError) params.set("photoError", String(res.photoError));
      router.push(`/members/${res.memberId}?${params}`);
    } catch {
      setError("Could not reach the server. Check the internet and try again.");
    } finally {
      setBusy(false);
    }
  }

  const phoneNote = existing ? (
    <p className="mt-1.5 rounded-lg bg-[#FDF3D3] px-2.5 py-1.5 text-[13px] text-[#5E3E00]">
      This number belongs to <b>{existing.name}</b>.{" "}
      <Link href={`/members/${existing.id}`} className="font-semibold underline">
        Open their profile to renew
      </Link>
    </p>
  ) : undefined;

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 pb-20 lg:pb-0 xl:grid-cols-[1.1fr_1fr] xl:items-start">
      <section className={`${CARD} p-4 sm:p-6`}>
        <p className={SECTION}>Member</p>
        <div className="mt-4">
          <PhotoPicker
            preview={preview}
            onPick={pickPhoto}
            onClear={() => {
              setPhoto(null);
              setPreview(null);
            }}
          />
          <p className={HINT}>Optional. Helps the front desk recognise members.</p>
        </div>
        <div className="mt-5">
          <MemberFields value={member} set={setM} phoneNote={phoneNote} />
        </div>
      </section>

      <section className={`${CARD} p-4 sm:p-6 xl:sticky xl:top-6`}>
        <p className={SECTION}>Plan &amp; fee</p>
        <div className="mt-4">
          <MembershipFields plans={plans} form={form} set={set} showAdmissionFee />
        </div>
        <Problem message={error} />
        {/* Phone: the save button stays in reach above the bottom tabs while the form is filled in. */}
        <div className="no-print fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 flex gap-2 border-t border-line bg-white px-4 py-2.5 lg:static lg:mt-5 lg:justify-end lg:border-0 lg:bg-transparent lg:p-0">
          <Link href="/members" className={`${PLAIN} hidden lg:inline-flex`}>
            Cancel
          </Link>
          <button type="submit" disabled={busy || plans.length === 0 || Boolean(existing)} className={`${CTA} h-12 flex-1 text-base lg:h-10 lg:flex-none lg:text-sm`}>
            <UserPlus size={16} /> {busy ? "Saving…" : "Save admission"}
          </button>
        </div>
      </section>
    </form>
  );
}
