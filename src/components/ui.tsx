import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, BellRing, Cake, CalendarCheck, Chart, IndianRupee, PhoneCall, Receipt, RefreshCw, Store, UserPlus, Users, UserX, Wallet, type IconType } from "./icons";
import { Scene, type SceneName } from "./art";
import { CARD } from "@/lib/look";
import { inr } from "@/lib/money";

/* Display pieces with no state, usable from server pages.  */

export type Tone = "plain" | "brand" | "good" | "warn" | "bad";

const TEXT: Record<Tone, string> = {
  plain: "text-navy",
  brand: "text-accent",
  good: "text-good",
  warn: "text-amber-700",
  bad: "text-rose-700",
};
const DOT: Record<Tone, string> = {
  plain: "bg-slate-400",
  brand: "bg-accent",
  good: "bg-good",
  warn: "bg-amber-500",
  bad: "bg-rose-500",
};

/** A status in words, with a small dot in its colour. */
export function Status({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-[14px] font-semibold ${tone === "plain" ? "text-slate-600" : TEXT[tone]}`}>
      <span className={`size-2 shrink-0 rounded-full ${DOT[tone]}`} aria-hidden="true" />
      {children}
    </span>
  );
}

export function PageHead({ title, sub, actions, back, art }: { title: string; /** The page's own line drawing, beside its title. */ art?: SceneName; sub?: ReactNode; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-4">
      {back && (
        <Link href={back.href} className="-mt-2 mb-1 inline-flex h-9 items-center gap-1.5 text-[14px] font-semibold text-slate-600 hover:text-navy">
          <ArrowLeft size={16} /> {back.label}
        </Link>
      )}
      <div className={`flex items-center justify-between gap-3 ${art ? "" : "flex-wrap"}`}>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[30px] font-semibold leading-[1.02] text-ink sm:text-[38px]">{title}</h1>
          {sub && <div className="mt-1 max-w-[70ch] text-[15px] text-slate-500">{sub}</div>}
        </div>
        {art && <Scene name={art} className={`w-[92px] shrink-0 sm:w-[132px] ${actions ? "hidden sm:block" : ""}`} />}
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

/** Numbers side by side, each on its own tile. `cols` are the grid columns, chosen so every row is full. */
export function Figures({ cols, children }: { cols: string; children: ReactNode }) {
  return <div className={`grid gap-2.5 sm:gap-3 ${cols}`}>{children}</div>;
}

/** The chip and the icon of each number tile, by its label, so the same number looks the same on every screen. */
const CLAY = "bg-accent-tint text-accent-dim";
const GOOD = "bg-good/15 text-good";
const OCHRE = "bg-amber-50 text-amber-700";
const BAD = "bg-rose-50 text-rose-700";
const LOOK: Record<string, [string, IconType]> = {
  Active: [GOOD, Users],
  "Ending soon": [OCHRE, BellRing],
  Expired: [BAD, UserX],
  "Fees due": [OCHRE, Wallet],
  Today: [GOOD, IndianRupee],
  "This month": [CLAY, Chart],
  "Came today": [GOOD, CalendarCheck],
  "Not coming": [BAD, UserX],
  Enquiries: [CLAY, PhoneCall],
  Birthdays: [OCHRE, Cake],
  Collected: [GOOD, IndianRupee],
  Cash: [CLAY, Wallet],
  UPI: [CLAY, Receipt],
  "Card / bank": [CLAY, Receipt],
  "New admissions": [GOOD, UserPlus],
  "Discount given": [CLAY, Receipt],
  Spent: [BAD, Wallet],
  Profit: [GOOD, Chart],
  Loss: [BAD, Chart],
  "Plans renewed": [GOOD, RefreshCw],
  "Not renewed": [BAD, UserX],
  Gyms: [CLAY, Store],
  "Subscription due": [OCHRE, BellRing],
  "Active members": [CLAY, Users],
  Members: [CLAY, Users],
  "Gyms collected": [CLAY, IndianRupee],
  "Last payment": [CLAY, Receipt],
};

export function Figure({ label, value, sub, tone = "plain", href }: { label: string; value: ReactNode; sub?: ReactNode; tone?: Tone; href?: string }) {
  const [colour, Icon] = LOOK[label] ?? [CLAY, Chart];
  const inner = (
    <>
      <div className="flex items-center gap-2.5">
        <span className={`hidden size-9 shrink-0 items-center justify-center rounded-full sm:flex ${colour}`} aria-hidden="true">
          <Icon size={18} />
        </span>
        <div className="min-w-0 text-[14px] font-semibold leading-tight text-slate-600">{label}</div>
      </div>
      <div className={`mt-2 truncate font-display text-[22px] font-semibold leading-none sm:mt-3 sm:text-[30px] ${TEXT[tone]}`}>{value}</div>
      {sub && <div className="mt-1.5 truncate text-[13px] text-slate-500">{sub}</div>}
    </>
  );
  const cls = `${CARD} flex min-w-0 flex-col p-3 sm:p-4`;
  return href ? (
    <Link href={href} className={`${cls} tile-lift`}>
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
        <h2 className="font-display text-[16px] font-semibold leading-tight  text-navy">
          {title}
          {count !== undefined && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[13px] font-semibold text-slate-600">{count}</span>}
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
      <p className="mt-4 font-display text-[16px] font-semibold text-navy">{title}</p>
      {sub && <p className="mt-1 max-w-sm text-[14px] text-slate-500">{sub}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const TABLE = "w-full border-collapse text-[14px]";
export const TH = "border-b border-line bg-slate-50 px-3 py-2.5 text-left text-[13px] font-semibold text-slate-500 whitespace-nowrap first:pl-5 last:pr-5";
export const TD = "border-b border-line px-3 py-3 align-middle first:pl-5 last:pr-5";
export const TR = "transition-colors hover:bg-slate-50 [&:last-child>td]:border-b-0";

const AVATAR = ["bg-ink", "bg-accent", "bg-[#6f5519]", "bg-good"];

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
    <span style={{ ...style, fontSize: size * 0.36 }} className={`flex shrink-0 items-center justify-center rounded-full font-display font-semibold text-white ${fill}`}>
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
        {!compact && <span className="text-[14px] font-semibold text-good">{inr(off)} off</span>}
      </span>
    );
  }
  if (final > list) {
    return (
      <span className="inline-flex flex-wrap items-center gap-x-1.5">
        <span className="font-semibold text-slate-900">{inr(final)}</span>
        {!compact && <span className="text-[14px] text-slate-500">(normal {inr(list)})</span>}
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
    <p className={`text-[14px] text-slate-500 ${className}`}>
      Send from the gym&apos;s WhatsApp: <b className="font-semibold text-slate-700">{p}</b>
    </p>
  );
}
