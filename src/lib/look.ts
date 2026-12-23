/* The look: a blue header, white panels on a grey floor, round buttons, yellow for the main action. No shadows or gradients. */

/** On a phone a panel runs edge to edge, like the phone's own lists; on a computer it is a bordered box. */
export const CARD = "-mx-4 border-y border-line bg-white sm:mx-0 sm:rounded-2xl sm:border";

export const FIELD =
  "min-h-11 w-full rounded-xl border border-[#B9C2D0] bg-white px-3.5 py-2.5 text-[15px] text-navy placeholder:text-slate-500 hover:border-slate-500 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent disabled:bg-slate-50 disabled:text-slate-500 [@media(pointer:coarse)]:text-[16px]";

export const LABEL = "mb-1.5 block text-[14px] font-semibold text-navy";
export const HINT = "mt-1 text-[13px] text-slate-600";

const BTN =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50";
const OUTLINE = "bg-white text-navy border border-[#B9C2D0] hover:border-navy";
export const PRIMARY = `${BTN} h-10 px-3.5 text-[14px] bg-accent text-white hover:bg-accent-dim`;
/** The main thing to do on a page: new admission, add plan, open gym. */
export const CTA = `${BTN} h-10 px-4 text-[14px] bg-plate-yellow text-navy hover:bg-[#F5B400]`;
export const SECONDARY = `${BTN} h-10 px-3.5 text-[14px] ${OUTLINE}`;
export const PLAIN = `${BTN} h-10 px-3.5 text-[14px] text-navy hover:bg-navy/[0.06]`;
export const DANGER = `${BTN} h-10 px-3.5 text-[14px] bg-rose-700 text-white hover:bg-rose-800`;
/** Small buttons are a little taller on touch screens, so a thumb can hit them. */
const TOUCH = "[@media(pointer:coarse)]:h-9";
export const SMALL = `${BTN} ${TOUCH} h-8 px-3 text-[13px] ${OUTLINE}`;
export const SMALL_PRIMARY = `${BTN} ${TOUCH} h-8 bg-accent px-3 text-[13px] text-white hover:bg-accent-dim`;
/** The buttons on a member's row. All one size, so they line up from row to row. */
const ROW = `${BTN} ${TOUCH} h-8 min-w-[92px] gap-1.5 px-3 text-[13px]`;
export const ROW_RENEW = `${ROW} bg-accent-tint text-accent hover:bg-[#D5DEF6]`;
export const ROW_COLLECT = `${ROW} bg-[#FDF3D3] text-[#6B4600] hover:bg-[#FAE9B0]`;
export const WHATSAPP = `${ROW} bg-good-bg text-[#0A6B33] hover:bg-[#CFE9D9]`;
/** Beside those buttons: at the far end on a phone, before them on a computer, so it never moves them. */
export const ROW_NOTE = "ml-auto text-[13px] text-slate-600 sm:order-first sm:ml-0 xl:order-last xl:ml-auto";
export const WHATSAPP_BIG = `${BTN} h-10 px-3.5 text-[14px] bg-[#0B7F3C] text-white hover:bg-[#096A32]`;
/** The heading of a section inside a page. */
export const SECTION = "font-display text-[18px] font-bold leading-tight text-navy";

/** Filters above a list: underlined tabs in a row that scrolls sideways on a phone. */
export const TABS = "no-scrollbar -mx-4 mb-4 flex gap-5 overflow-x-auto border-b border-[#C6CEDA] px-4 sm:mx-0 sm:px-0";
export const tab = (on: boolean) =>
  `-mb-px flex h-11 shrink-0 items-center gap-1.5 border-b-[3px] text-[15px] ${on ? "border-plate-yellow font-semibold text-accent" : "border-transparent font-medium text-slate-600 hover:text-navy"}`;

/** One choice out of a few (gender, payment mode, days or months). */
export const choice = (on: boolean) =>
  `rounded-full border text-[14px] font-semibold transition-colors ${on ? "border-plate-yellow bg-plate-yellow text-navy" : "border-[#B9C2D0] bg-white text-navy hover:border-navy"}`;
