import "server-only";
import { headers } from "next/headers";
import { keyedHash, knownDevice } from "./auth";
import { addLoginTry, clearLoginTries, dropOldLoginTries, loginTries, type LoginTry } from "./store";

/*
 * Limits password guessing without letting a stranger lock the owner out.
 *
 *  - Each device or internet address gets LOCK_AFTER wrong tries on a login, then waits.
 *  - A phone that has signed in to a login before is counted by itself, so nobody else's tries touch it.
 *  - All unknown devices together get UNKNOWN_LIMIT tries, so guessing from many addresses stops too.
 *    Reaching it only blocks devices that never signed in to that login.
 *
 * The tries are kept in the database, so the limit holds across all of Vercel's servers.
 */

export const LOCK_AFTER = 5;
export const LOCK_MINUTES = 15;
const UNKNOWN_LIMIT = 50;
/** The super admin is not a database row, so their tries are kept under this name. */
export const SUPER_LOGIN = "super";

const windowStart = () => new Date(Date.now() - LOCK_MINUTES * 60_000).toISOString();

async function whoIsTrying(login: string): Promise<{ source: string; known: boolean }> {
  const device = await knownDevice(login);
  if (device) return { source: keyedHash(`device:${device}`), known: true };
  // Vercel sets these itself, so a visitor cannot choose them there. UNKNOWN_LIMIT covers other hosts.
  const h = await headers();
  const address = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return { source: keyedHash(`address:${address}`), known: false };
}

/** Tries that count against someone, given the most they may have. */
function over(tries: LoginTry[], source: string, known: boolean, extra: number) {
  if (tries.filter((t) => t.source === source).length + extra > LOCK_AFTER) return true;
  return !known && tries.filter((t) => !t.known).length + extra > UNKNOWN_LIMIT;
}

/**
 * Counts one try, before the password is checked. `allowed` is false when there were too many;
 * call `passed` once the password is right.
 */
export async function countTry(login: string): Promise<{ allowed: boolean; passed: () => Promise<void> }> {
  const { source, known } = await whoIsTrying(login);
  const passed = () => clearLoginTries(login, source);
  // Already at the limit: refuse without saving more rows.
  if (over(await loginTries(login, windowStart()), source, known, 1)) return { allowed: false, passed };
  await dropOldLoginTries(windowStart());
  await addLoginTry(login, source, known);
  // Read again after saving, so many tries sent at the same moment cannot all slip past.
  return { allowed: !over(await loginTries(login, windowStart()), source, known, 0), passed };
}

/** For the super admin's screen: some device or address is locked out of this login now. */
export async function hasLockedTries(login: string): Promise<boolean> {
  const tries = await loginTries(login, windowStart());
  const by = new Map<string, number>();
  for (const t of tries) by.set(t.source, (by.get(t.source) ?? 0) + 1);
  return [...by.values()].some((n) => n >= LOCK_AFTER) || tries.filter((t) => !t.known).length >= UNKNOWN_LIMIT;
}
