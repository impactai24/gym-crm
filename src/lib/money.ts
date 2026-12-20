const INR = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** ₹1,200 */
export const inr = (n: number) => `₹${INR.format(Math.round(n || 0))}`;

/** Whole rupees from a form value; NaN when it is not a whole number ≥ 0. */
export function toRupees(v: unknown): number {
  if (typeof v === "number") return Number.isInteger(v) && v >= 0 ? v : NaN;
  const s = String(v ?? "").replace(/[,₹\s]/g, "");
  if (s === "") return 0;
  return /^\d+$/.test(s) ? Number(s) : NaN;
}

/** Discount as a share of the normal price, e.g. 8 for ₹100 off ₹1,200. */
export const discountPercent = (list: number, final: number) => (list > 0 && final < list ? Math.round(((list - final) / list) * 100) : 0);
