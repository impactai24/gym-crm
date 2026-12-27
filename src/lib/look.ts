/* The look of the CreateVerse CRM: ink buttons, white tiles with soft shadows, pills for tabs. The .tile and .btn styles are in globals.css. */

export const CARD = "tile";

export const FIELD =
  "min-h-11 w-full rounded-xl border border-slate-900/[0.13] bg-white px-3.5 py-2.5 text-[14px] font-medium text-navy shadow-[0_1px_2px_rgb(15_23_42/0.04)] placeholder:font-normal placeholder:text-slate-500 hover:border-slate-400 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent disabled:bg-slate-50 disabled:text-slate-500 [@media(pointer:coarse)]:text-[16px]";

export const LABEL = "mb-1.5 block text-[13px] font-semibold text-slate-700";
export const HINT = "mt-1 text-[13px] text-slate-600";

export const PRIMARY = "btn btn-primary h-10 px-4 text-[13px]";
/** The main thing to do on a page: new admission, add plan, open gym. */
export const CTA = PRIMARY;
export const SECONDARY = "btn btn-quiet h-10 px-4 text-[13px]";
export const PLAIN = "btn h-10 px-4 text-[13px] text-slate-700 hover:bg-slate-100";
export const DANGER = "btn h-10 px-4 text-[13px] bg-rose-700 text-white hover:bg-rose-800";
/** Small buttons are a little taller on touch screens, so a thumb can hit them. */
const TOUCH = "[@media(pointer:coarse)]:h-9";
export const SMALL = `btn btn-quiet ${TOUCH} h-8 !rounded-[10px] px-3 text-[13px]`;
export const SMALL_PRIMARY = `btn btn-primary ${TOUCH} h-8 !rounded-[10px] px-3 text-[13px]`;
/** The buttons on a member's row. All one size, so they line up from row to row. */
const ROW = `${TOUCH} h-8 min-w-[92px] !gap-1.5 !rounded-[10px] px-3 text-[13px]`;
export const ROW_RENEW = `btn btn-quiet ${ROW}`;
export const ROW_COLLECT = `btn btn-primary ${ROW}`;
export const WHATSAPP = `btn btn-quiet ${ROW}`;
/** Beside those buttons: at the far end on a phone, before them on a computer, so it never moves them. */
export const ROW_NOTE = "ml-auto text-[13px] text-slate-600 sm:order-first sm:ml-0 xl:order-last xl:ml-auto";
export const WHATSAPP_BIG = SECONDARY;
/** The heading of a section inside a page. */
export const SECTION = "font-display text-[16px] font-semibold leading-tight tracking-tight text-navy";

/** Filters above a list: pills in a row that scrolls sideways on a phone. The picked one is dark. */
export const TABS = "no-scrollbar -mx-4 mb-4 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0";
export const tab = (on: boolean) =>
  `flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] transition-colors ${on ? "bg-slate-900 font-medium text-white" : "font-medium text-slate-600 hover:bg-slate-100 hover:text-navy"}`;

/** One choice out of a few (gender, payment mode, days or months). */
export const choice = (on: boolean) =>
  `rounded-xl border text-[13px] font-semibold transition-colors ${on ? "border-slate-900 bg-slate-900 text-white" : "border-slate-900/[0.13] bg-white text-slate-700 hover:border-slate-400"}`;
