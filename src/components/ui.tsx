import Link from "next/link";
import type { ReactNode } from "react";
import { CARD } from "@/lib/look";
import { inr } from "@/lib/money";

/* Display pieces with no state, usable from server pages. After the CreateVerse admin kit. */

export type Tone = "plain" | "brand" | "good" | "warn" | "bad" | "orange";

const PILL: Record<Tone, string> = {
  plain: "border-slate-200 bg-white text-slate-600",
  brand: "border-sky-200 bg-sky-50 text-accent-dim",
  good: "border-transparent bg-good-bg text-good",
  warn: "border-transparent bg-amber-100 text-amber-800",
  bad: "border-transparent bg-rose-100 text-rose-700",
  orange: "border-transparent bg-brand-sun text-brand-orangedark",
};
const TEXT: Record<Tone, string> = {
  plain: "text-slate-900",
  brand: "text-accent-dim",
  good: "text-good",
  warn: "text-amber-700",
  bad: "text-rose-700",
  orange: "text-brand-orangedark",
};
const DOT: Record<Tone, string> = {
  plain: "bg-slate-400",
  brand: "bg-accent",
  good: "bg-good-dot",
  warn: "bg-amber-500",
  bad: "bg-rose-500",
  orange: "bg-brand-orange",
};

export function Pill({ tone = "plain", children, title }: { tone?: Tone; children: ReactNode; title?: string }) {
  return (
    <span title={title} className={`inline-block whitespace-nowrap rounded-full border px-2 py-px text-xs font-semibold ${PILL[tone]}`}>
      {children}
    </span>
  );
}

export function Dot({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap font-semibold ${TEXT[tone]}`}>
      <span className={`size-2 rounded-full ${DOT[tone]}`} aria-hidden="true" />
      {children}
    </span>
  );
}

export function PageHead({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-display text-[28px] font-bold leading-tight tracking-[-0.03em] text-ink sm:text-[32px]">{title}</h1>
        {sub && <div className="mt-1 text-sm text-slate-500">{sub}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

type IconType = React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;

export function Tile({ label, value, sub, tone = "plain", icon: Icon, href }: { label: string; value: ReactNode; sub?: ReactNode; tone?: Tone; icon?: IconType; href?: string }) {
  const inner = (
    <>
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-semibold text-slate-500">{label}</div>
        {Icon && <Icon size={18} strokeWidth={1.8} className={tone === "plain" ? "text-slate-400" : TEXT[tone]} />}
      </div>
      <div className={`mt-2 font-display text-[28px] font-bold leading-none tracking-[-0.03em] ${TEXT[tone]}`}>{value}</div>
      <div className="mt-1.5 min-h-[1.2em] truncate text-xs text-slate-500">{sub}</div>
    </>
  );
  const cls = `${CARD} flex min-w-0 flex-col p-4`;
  return href ? (
    <Link href={href} className={`${cls} transition hover:-translate-y-px hover:shadow-[0_18px_40px_-20px_rgba(16,42,67,0.3)]`}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

export function Panel({ title, count, actions, children, className = "" }: { title: string; count?: number; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`${CARD} overflow-hidden ${className}`}>
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-navy/[0.06] px-5 py-3">
        <h2 className="text-[15px] font-semibold tracking-tight text-navy">
          {title}
          {count !== undefined && <span className="ml-1.5 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">{count}</span>}
        </h2>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

export function Empty({ icon: Icon, title, sub, action }: { icon: IconType; title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-sky-50 text-accent-dim">
        <Icon size={22} />
      </span>
      <p className="mt-3 font-semibold text-slate-900">{title}</p>
      {sub && <p className="mt-1 max-w-sm text-sm text-slate-500">{sub}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const TABLE = "w-full border-collapse text-[13px]";
export const TH = "border-b border-navy/[0.06] bg-[#F7F9FC] px-3 py-3 text-left text-xs font-semibold text-navy/50 whitespace-nowrap first:pl-5 last:pr-5";
export const TD = "border-b border-navy/[0.05] px-3 py-3 align-middle first:pl-5 last:pr-5";
export const TR = "transition-colors hover:bg-[#F5F9FD] [&:last-child>td]:border-b-0";

const AVATAR_TONES = ["bg-sky-100 text-sky-700", "bg-orange-100 text-orange-700", "bg-emerald-100 text-emerald-700", "bg-violet-100 text-violet-700", "bg-amber-100 text-amber-800"];

/** Member photo, or their initials on a soft colour when there is none. */
export function Avatar({ member, size = 40 }: { member: { id: string; name: string; photo_path: string | null }; size?: number }) {
  const style = { width: size, height: size };
  if (member.photo_path) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/api/photo/${member.id}?v=${encodeURIComponent(member.photo_path)}`}
        alt=""
        style={style}
        className="shrink-0 rounded-full bg-slate-100 object-cover ring-2 ring-white"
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
  const tone = AVATAR_TONES[[...member.id].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATAR_TONES.length];
  return (
    <span style={{ ...style, fontSize: size * 0.36 }} className={`flex shrink-0 items-center justify-center rounded-full font-semibold ring-2 ring-white ${tone}`}>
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
        <span className="text-slate-400 line-through">{inr(list)}</span>
        <span className="font-semibold text-slate-900">{inr(final)}</span>
        {!compact && <Pill tone="good">{inr(off)} off</Pill>}
      </span>
    );
  }
  if (final > list) {
    return (
      <span className="inline-flex flex-wrap items-center gap-x-1.5">
        <span className="font-semibold text-slate-900">{inr(final)}</span>
        {!compact && <span className="text-xs text-slate-500">(normal {inr(list)})</span>}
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
    <p className={`text-xs text-slate-500 ${className}`}>
      Send from the gym&apos;s WhatsApp: <b className="font-semibold text-[#1a9e4b]">{p}</b>
    </p>
  );
}
