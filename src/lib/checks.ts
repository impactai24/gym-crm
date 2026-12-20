/* Shared checks for the server actions (a "use server" file may only export actions). */

/** A problem with what was typed: shown to the person as it is. */
export class Invalid extends Error {}
export const bad = (message: string): never => {
  throw new Invalid(message);
};

export const text = (v: unknown, max = 500) => String(v ?? "").trim().slice(0, max);

export function cleanPassword(v: unknown): string {
  const p = String(v ?? "");
  if (p.length < 8) bad("Password must be at least 8 characters.");
  if (p.length > 72) bad("Password is too long (72 characters at most).");
  return p;
}
