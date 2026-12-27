/* The .tile and .btn styles (panels and buttons with a lower edge) are in globals.css. */

export const CARD = "tile";

export const FIELD =
  "min-h-11 w-full rounded-xl border-[1.5px] border-line bg-card px-3.5 py-2 text-[15px] font-medium text-navy placeholder:font-normal placeholder:text-slate-500 hover:border-slate-400 focus:border-bright focus:outline-none focus:ring-4 focus:ring-bright/15 disabled:bg-slate-50 disabled:text-slate-500 [@media(pointer:coarse)]:text-[16px]";

export const LABEL = "mb-1.5 block text-[14px] font-semibold text-ink";
export const HINT = "mt-1 text-[14px] text-slate-600";

export const PRIMARY = "btn btn-primary h-10 px-4 text-[14px]";
/** The main thing to do on a page: new admission, add plan, open gym. */
export const CTA = PRIMARY;
export const SECONDARY = "btn btn-quiet h-10 px-4 text-[14px]";
export const PLAIN = "btn h-10 px-4 text-[14px] text-slate-700 hover:bg-slate-100";
export const DANGER = "btn btn-danger h-10 px-4 text-[14px]";
/** Small buttons are a little taller on touch screens, so a thumb can hit them. */
const TOUCH = "[@media(pointer:coarse)]:h-9";
export const SMALL = `btn btn-quiet ${TOUCH} h-8 px-3 text-[14px]`;
export const SMALL_PRIMARY = `btn btn-primary ${TOUCH} h-8 px-3 text-[14px]`;
/** The buttons on a member's row. All one size, so they line up from row to row. */
const ROW = "h-9 min-w-[102px] px-3 text-[14px] [@media(pointer:coarse)]:h-10";
export const ROW_RENEW = `btn btn-soft ${ROW}`;
export const ROW_COLLECT = `btn btn-soft ${ROW}`;
export const WHATSAPP = `btn btn-wa ${ROW}`;
/** Beside those buttons: at the far end on a phone, before them on a computer, so it never moves them. */
export const ROW_NOTE = "ml-auto text-[14px] text-slate-600 sm:order-first sm:ml-0 xl:order-last xl:ml-auto";
export const WHATSAPP_BIG = "btn btn-wa h-10 px-4 text-[14px]";
/** The heading of a section inside a page. */
export const SECTION = "font-display text-[18px] font-semibold leading-tight  text-navy";

/** Filters above a list: buttons in a row that scrolls sideways on a phone. The picked one is pale blue. */
export const TABS = "no-scrollbar -mx-4 mb-4 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0";
export const tab = (on: boolean) =>
  `flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[14px] transition-colors ${on ? "bg-accent font-semibold text-ink" : "font-medium text-slate-600 hover:bg-paper-3/70 hover:text-ink"}`;

/** One choice out of a few (gender, payment mode, days or months). */
export const choice = (on: boolean) =>
  `rounded-xl border-[1.5px] text-[14px] font-semibold transition-colors ${on ? "border-ink bg-accent text-ink" : "border-line bg-card text-slate-700 hover:border-slate-400"}`;

/** Renew and Collect at full size, white as in the lists. */
export const RENEW_BIG = "btn btn-soft h-10 px-4 text-[14px]";
