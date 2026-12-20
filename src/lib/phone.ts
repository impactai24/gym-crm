/** A member's mobile number as 10 digits ("98765 43210", "+91 98765-43210", "098765 43210" all work). */
export function normalizePhone(input: unknown): string {
  let d = String(input ?? "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d;
}

export const isValidPhone = (p: string) => /^[6-9]\d{9}$/.test(p);

/** 98765 43210 */
export const fmtPhone = (p: string) => (p.length === 10 ? `${p.slice(0, 5)} ${p.slice(5)}` : p);
