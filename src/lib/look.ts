/* The look, taken from the CreateVerse admin panel: white cards on a pale slate ground, sky blue for what you press. */

export const CARD =
  "rounded-[20px] bg-white ring-1 ring-navy/[0.06] shadow-[0_1px_2px_rgba(16,42,67,0.04),0_12px_32px_-20px_rgba(16,42,67,0.18)]";

export const FIELD =
  "min-h-11 w-full rounded-xl border border-navy/10 bg-white px-3.5 py-2.5 text-[14px] text-navy placeholder:text-navy/35 transition hover:border-navy/20 focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10 disabled:bg-slate-50 disabled:text-slate-500 [@media(pointer:coarse)]:text-[16px]";

export const LABEL = "mb-1.5 block text-[13px] font-semibold text-navy";
export const HINT = "mt-1 text-xs text-slate-500";

const BTN =
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition disabled:pointer-events-none disabled:opacity-50";
export const PRIMARY = `${BTN} h-10 px-4 text-sm bg-accent text-white shadow-[0_8px_18px_-10px_rgba(2,132,199,0.8)] hover:bg-accent-dim`;
export const ORANGE = `${BTN} h-10 px-4 text-sm bg-brand-orange text-white shadow-[0_8px_18px_-10px_rgba(234,88,12,0.8)] hover:bg-brand-orangedark`;
export const SECONDARY = `${BTN} h-10 px-4 text-sm bg-white text-navy ring-1 ring-navy/10 hover:ring-navy/25`;
export const PLAIN = `${BTN} h-10 px-4 text-sm text-navy/80 hover:bg-navy/[0.05] hover:text-navy`;
export const DANGER = `${BTN} h-10 px-4 text-sm bg-rose-600 text-white hover:bg-rose-700`;
/** Small buttons grow to 40px on touch screens, so a thumb can hit them. */
const TOUCH = "[@media(pointer:coarse)]:h-10 [@media(pointer:coarse)]:px-3.5";
export const SMALL = `${BTN} ${TOUCH} h-8 bg-white px-3 text-xs text-navy/80 ring-1 ring-navy/10 hover:ring-navy/25 hover:text-navy`;
export const SMALL_PRIMARY = `${BTN} ${TOUCH} h-8 bg-accent px-3 text-xs text-white hover:bg-accent-dim`;
export const WHATSAPP = `${BTN} ${TOUCH} h-8 bg-[#25D366] px-3 text-xs text-white hover:bg-[#1ebe5b]`;
export const EYEBROW = "text-xs font-bold uppercase tracking-wider text-slate-500";
