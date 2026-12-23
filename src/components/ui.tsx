import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "./icons";
import { PLATE, Scene, type SceneName } from "./art";
import { CARD } from "@/lib/look";
import { inr } from "@/lib/money";

/* Display pieces with no state, usable from server pages.  */

export type Tone = "plain" | "brand" | "good" | "warn" | "bad";

const TEXT: Record<Tone, string> = {
  plain: "text-navy",
  brand: "text-accent",
  good: "text-good",
  warn: "text-[#8A5A00]",
  bad: "text-[#B02A1E]",
};
const DISC: Record<Tone, string> = {
  plain: "#A9B4C6",
  brand: PLATE.blue,
  good: PLATE.green,
  warn: PLATE.yellow,
  bad: PLATE.red,
};

/** A status in words, with a small plate in its colour. */
export function Status({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-[14px] font-semibold ${tone === "plain" ? "text-slate-600" : TEXT[tone]}`}>
      <svg viewBox="0 0 12 12" className="size-3 shrink-0" aria-hidden="true">
        <circle cx="6" cy="6" r="6" fill={DISC[tone]} />
        <circle cx="6" cy="6" r="1.8" fill="#fff" />
      </svg>
      {children}
    </span>
  );
}

/** Phone: a blue band that carries on from the top bar. Computer: a plain heading. */
export function PageHead({ title, sub, actions, back }: { title: string; sub?: ReactNode; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="-mx-4 -mt-5 mb-4 gym-lines gym-lines-below bg-accent px-4 pb-5 pt-2 text-white sm:mx-0 sm:mt-0 sm:bg-transparent sm:bg-none sm:p-0 sm:text-ink">
      {back && (
        <Link href={back.href} className="mb-1 inline-flex h-9 items-center gap-1.5 text-[14px] font-semibold text-white/85 hover:underline sm:text-slate-600">
          <ArrowLeft size={16} /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[26px] font-bold leading-[1.15] sm:text-[32px]">{title}</h1>
          {sub && <div className="mt-1 max-w-[70ch] text-[14px] text-white/85 sm:text-[15px] sm:text-slate-600">{sub}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

/** Numbers side by side on one white strip, with a thin line between them. `cols` are the grid columns, chosen so every row is full. */
export function Figures({ cols, children }: { cols: string; children: ReactNode }) {
  return <div className={`-mx-4 grid gap-px overflow-hidden bg-line sm:mx-0 sm:rounded-2xl ${cols}`}>{children}</div>;
}

export function Figure({ label, value, sub, tone = "plain", href }: { label: string; value: ReactNode; sub?: ReactNode; tone?: Tone; href?: string }) {
  const inner = (
    <>
      <div className="truncate text-[13px] font-medium text-slate-600">{label}</div>
      <div className={`mt-0.5 truncate font-display text-[20px] font-bold leading-tight sm:text-[24px] ${TEXT[tone]}`}>{value}</div>
      {sub && <div className="truncate text-[12px] text-slate-600 sm:text-[13px]">{sub}</div>}
    </>
  );
  const cls = "min-w-0 bg-white px-4 py-3";
  return href ? (
    <Link href={href} className={`${cls} block hover:bg-[#F6F8FA]`}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

export function Panel({ title, count, actions, children, className = "" }: { title: string; count?: number; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`${CARD} overflow-hidden ${className}`}>
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
        <h2 className="font-display text-[18px] font-bold leading-tight text-navy">
          {title}
          {count !== undefined && <span className="ml-2 font-medium text-slate-500">{count}</span>}
        </h2>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

export function Empty({ art, title, sub, action }: { art: SceneName; title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-9 text-center">
      <Scene name={art} />
      <p className="mt-4 font-display text-[18px] font-bold text-navy">{title}</p>
      {sub && <p className="mt-0.5 max-w-sm text-[15px] text-slate-600">{sub}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const TABLE = "w-full border-collapse text-[14px]";
export const TH = "border-b border-line bg-[#F6F8FA] px-3 py-3 text-left text-[13px] font-semibold text-slate-600 whitespace-nowrap first:pl-5 last:pr-5";
export const TD = "border-b border-line px-3 py-3 align-middle first:pl-5 last:pr-5";
export const TR = "transition-colors hover:bg-[#F6F8FA] [&:last-child>td]:border-b-0";

const AVATAR = ["bg-[#FFE08A]", "bg-[#BFE8CC]", "bg-[#C9D7FF]", "bg-[#FFCFC8]"];

/** Member photo, or their initials when there is none. */
export function Avatar({ member, size = 40 }: { member: { id: string; name: string; photo_path: string | null }; size?: number }) {
  const style = { width: size, height: size };
  if (member.photo_path) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/api/photo/${member.id}?v=${encodeURIComponent(member.photo_path)}`}
        alt=""
        style={style}
        className="shrink-0 rounded-full bg-slate-100 object-cover"
        loading="lazy"
      />
    );
  }
  const initials = member.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  const fill = AVATAR[[...member.id].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATAR.length];
  return (
    <span style={{ ...style, fontSize: size * 0.36 }} className={`flex shrink-0 items-center justify-center rounded-full font-display font-semibold text-navy ${fill}`}>
      {initials || "?"}
    </span>
  );
}

/** ₹1,200 → ₹1,100, shown as a crossed-out normal price and the discount. */
export function PriceLine({ list, final, compact }: { list: number; final: number; compact?: boolean }) {
  if (final < list) {
    const off = list - final;
    return (
      <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
        <span className="text-slate-500 line-through">{inr(list)}</span>
        <span className="font-semibold text-slate-900">{inr(final)}</span>
        {!compact && <span className="text-[13px] font-semibold text-good">{inr(off)} off</span>}
      </span>
    );
  }
  if (final > list) {
    return (
      <span className="inline-flex flex-wrap items-center gap-x-1.5">
        <span className="font-semibold text-slate-900">{inr(final)}</span>
        {!compact && <span className="text-[13px] text-slate-500">(normal {inr(list)})</span>}
      </span>
    );
  }
  return <span className="font-semibold text-slate-900">{inr(final)}</span>;
}

/** Which WhatsApp to send from: the app can't choose the sender, so it says which phone to use. */
export function SendFrom({ phone, className = "" }: { phone: string; className?: string }) {
  if (!phone) return null;
  const p = phone.length === 10 ? `${phone.slice(0, 5)} ${phone.slice(5)}` : phone;
  return (
    <p className={`text-[13px] text-slate-500 ${className}`}>
      Send from the gym&apos;s WhatsApp: <b className="font-semibold text-[#0B7F3C]">{p}</b>
    </p>
  );
}
