import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "@/components/icons";
import { TornEdge } from "@/components/art";
import { WhatsAppButton } from "@/components/actions-ui";
import { getGym, messageLink } from "@/lib/data";
import { SendFrom } from "@/components/ui";
import { fmtDate, todayIST } from "@/lib/dates";
import { PLAIN } from "@/lib/look";
import { inr } from "@/lib/money";
import { fmtPhone } from "@/lib/phone";
import { payModeLabel } from "@/lib/types";
import PrintButton from "./print-button";

export const metadata = { title: "Receipt" };
export const dynamic = "force-dynamic";

export default async function ReceiptPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ done?: string }> }) {
  const { id } = await params;
  const { done } = await searchParams;
  const today = todayIST();
  const { payments, summaries, gym } = await getGym(today);
  const p = payments.find((x) => x.id === id);
  if (!p) notFound();
  const s = summaries.find((x) => x.member.id === p.member_id);
  if (!s) notFound();
  const ms = s.memberships.find((m) => m.id === p.membership_id);
  const earlier = payments.filter((x) => x.membership_id === p.membership_id && x.id !== p.id && (x.paid_on < p.paid_on || (x.paid_on === p.paid_on && x.receipt_no < p.receipt_no)));
  const paidBefore = earlier.reduce((n, x) => n + x.amount, 0);
  const balanceAfter = ms ? Math.max(0, ms.final_price + ms.admission_fee - paidBefore - p.amount) : 0;

  return (
    <div className="min-h-[100dvh] bg-paper px-4 print:bg-white py-6 sm:py-10">
      <div className="mx-auto max-w-md">
        <div className="no-print mb-4 flex items-center justify-between">
          <Link href={`/members/${s.member.id}`} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-slate-500 hover:text-navy">
            <ArrowLeft size={15} /> {s.member.name}
          </Link>
          <Link href="/" className={PLAIN}>
            Home
          </Link>
        </div>

        {done && (
          <p className="no-print mb-4 flex items-center gap-2 rounded-2xl bg-good-bg px-4 py-3 text-[13px] font-semibold text-good">
            <CheckCircle2 size={18} /> {done === "renewed" ? `Renewed, valid till ${fmtDate(ms?.end_date)}` : "Payment saved"}. Send the receipt below.
          </p>
        )}
        <article className="drop-shadow-[0_8px_16px_rgb(15_23_42/0.10)]">
          <div className="overflow-hidden rounded-t-2xl bg-white">
          <header className="gym-lines border-b border-line px-6 py-5 text-navy">
            <h1 className="font-display text-[21px] font-semibold tracking-tight">{gym.name}</h1>
            {(gym.address || gym.phone || gym.whatsapp_phone) && (
              <p className="mt-0.5 text-[13px] text-slate-500">{[gym.address, (gym.phone || gym.whatsapp_phone) && fmtPhone(gym.phone || gym.whatsapp_phone)].filter(Boolean).join(", ")}</p>
            )}
          </header>
          <div className="px-6 py-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[14px] text-slate-600">Fee receipt</p>
                <p className="font-display text-[21px] font-semibold leading-tight text-navy">No. {p.receipt_no}</p>
              </div>
              <p className="text-right text-[14px] text-slate-600">{fmtDate(p.paid_on)}</p>
            </div>

            <dl className="mt-5 space-y-2 text-[13px]">
              <Row label="Member" value={s.member.name} />
              <Row label="Mobile" value={fmtPhone(s.member.phone)} />
              {ms && <Row label="Plan" value={ms.plan_name} />}
              {ms && <Row label="Valid" value={`${fmtDate(ms.start_date)} – ${fmtDate(ms.end_date)}`} />}
            </dl>

            {ms && (
              <dl className="mt-5 space-y-2 border-t border-dashed border-slate-300 pt-4 text-[13px]">
                <Row label="Plan price" value={inr(ms.list_price)} />
                {ms.discount > 0 && <Row label="Discount" value={`− ${inr(ms.discount)}`} tone="text-good" />}
                {ms.admission_fee > 0 && <Row label="Admission fee" value={inr(ms.admission_fee)} />}
                <Row label="Total" value={inr(ms.final_price + ms.admission_fee)} bold />
                {paidBefore > 0 && <Row label="Paid earlier" value={inr(paidBefore)} />}
              </dl>
            )}

            <div className="mt-4 flex items-center justify-between rounded-2xl bg-good-bg px-4 py-3">
              <span className="text-[13px] font-semibold text-good">Received ({payModeLabel(p.mode)})</span>
              <span className="font-display text-[21px] font-semibold text-good">{inr(p.amount)}</span>
            </div>
            {balanceAfter > 0 ? (
              <p className="mt-3 text-right text-[13px] font-semibold text-amber-700">Balance due: {inr(balanceAfter)}</p>
            ) : (
              <p className="mt-3 text-right text-[13px] font-semibold text-good">Fully paid</p>
            )}
            {p.note && <p className="mt-2 text-[13px] italic text-slate-500">{p.note}</p>}
            <p className="mt-6 text-center text-[14px] text-slate-500">Thank you! Keep training.</p>
          </div>
          </div>
          <TornEdge />
        </article>

        <div className="no-print mt-4 flex flex-wrap justify-center gap-2">
          <WhatsAppButton big href={messageLink("receipt", s, gym, p)} memberId={s.member.id} membershipId={p.membership_id} kind="receipt" label="Send on WhatsApp" sentLabel="Sent" />
          <PrintButton />
        </div>
        <SendFrom phone={gym.whatsapp_phone} className="no-print mt-2 text-center" />
      </div>
    </div>
  );
}

function Row({ label, value, tone, bold }: { label: string; value: string; tone?: string; bold?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-500">{label}</dt>
      <dd className={`text-right ${bold ? "font-semibold text-slate-900" : "text-slate-800"} ${tone ?? ""}`}>{value}</dd>
    </div>
  );
}
