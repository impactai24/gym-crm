import "server-only";
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { endSession, getGymRow, getUser, isSessionEnded } from "./store";
import type { Gym, GymUser } from "./types";

/*
 * Two kinds of people sign in:
 *  - the super admin, with email + password (SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD in the environment),
 *    who adds gyms and can open any gym to help;
 *  - gym logins (gym_users rows), with mobile number + password, who only ever see their own gym.
 *
 * The cookie holds who it is, signed with an HMAC so it can't be edited. Every request re-checks the
 * login is still allowed: a reset password, a turned-off login or a suspended gym signs them out at once.
 * Each sign-in has its own id (s), and signing out ends that id on the server, so a copy of the cookie dies too.
 */

const COOKIE = "gym_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days: the counter phone stays signed in

const cleanEmail = (v: string) => v.trim().toLowerCase();
const superEmail = () => cleanEmail(process.env.SUPER_ADMIN_EMAIL ?? "");
const superPassword = () => process.env.SUPER_ADMIN_PASSWORD ?? "";
const sessionSecret = () => process.env.SESSION_SECRET ?? "";
const live = () => process.env.NODE_ENV === "production";

/**
 * What is missing before anyone can sign in, or "" when all is set.
 * Online, SESSION_SECRET must be its own long random value: a secret made from the password would let
 * anyone holding a login cookie test guesses of the super admin password on their own computer.
 */
export function authProblem(): string {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(superEmail())) return "SUPER_ADMIN_EMAIL (your email address) is missing.";
  if (superPassword().length < 8) return "SUPER_ADMIN_PASSWORD (8 or more characters) is missing.";
  if (live() && sessionSecret().length < 32) return "SESSION_SECRET (a random value of 32 or more characters) is missing.";
  return "";
}
export const authConfigured = () => authProblem() === "";
export const isSuperEmail = (email: string) => authConfigured() && cleanEmail(email) === superEmail();

/** Signs the cookie. Only when trying it on a computer may it fall back to one made from the password. */
const secret = () => sessionSecret() || createHash("sha256").update(`gym-session:${superPassword()}`).digest("hex");
/** Changes when the super admin password changes, so old super admin cookies stop working. Keyed, so it tells nothing about the password. */
const superVersion = () => createHmac("sha256", secret()).update(`v:${superPassword()}`).digest("hex").slice(0, 16);

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

// ---------------- passwords ----------------

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 32);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [kind, salt, hash] = stored.split("$");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const got = await scryptAsync(password, Buffer.from(salt, "base64"), 32);
  const want = Buffer.from(hash, "base64");
  return got.length === want.length && timingSafeEqual(got, want);
}

export const checkSuperPassword = (password: string) => authConfigured() && safeEqual(password, superPassword());

// ---------------- cookie ----------------

type Payload = { s?: string; e: number } & ( // s is missing on cookies from before sign-out was kept on the server
  | { k: "s"; v: string; g: string | null } // super admin, optionally inside a gym
  | { k: "o"; u: string; v: number } // gym login
);
const newSessionId = () => randomBytes(16).toString("hex");
const readCookie = async () => unseal((await cookies()).get(COOKIE)?.value);
/** An older cookie has no id of its own, so one is worked out from what is in it. */
const sessionId = (p: Payload) => p.s ?? keyedHash(`session:${JSON.stringify(p)}`);

function seal(p: Payload) {
  const body = Buffer.from(JSON.stringify(p)).toString("base64url");
  return `${body}.${createHmac("sha256", secret()).update(body).digest("base64url")}`;
}

function unseal(value: string | undefined): Payload | null {
  if (!value) return null;
  const [body, sig] = value.split(".");
  if (!body || !sig || !safeEqual(sig, createHmac("sha256", secret()).update(body).digest("base64url"))) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as Payload;
    return p.e > Date.now() ? p : null;
  } catch {
    return null;
  }
}

async function write(p: Payload) {
  (await cookies()).set(COOKIE, seal(p), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

const expiry = () => Date.now() + MAX_AGE * 1000;

export const signInSuper = () => write({ k: "s", v: superVersion(), g: null, s: newSessionId(), e: expiry() });
export const signInUser = (u: GymUser) => write({ k: "o", u: u.id, v: u.session_version, s: newSessionId(), e: expiry() });
export async function signOut() {
  const p = await readCookie();
  (await cookies()).delete(COOKIE);
  // A super admin's cookie is written again, with the same id and a later end, each time they open a gym: so end it for the longest it can last.
  if (p) await endSession(sessionId(p), expiry());
}

// ---------------- devices that have signed in before ----------------

const DEVICE_COOKIE = "gym_device";
const DEVICE_AGE = 60 * 60 * 24 * 365;
/** Hashes for the sign-in limit. The prefix keeps them apart from the session cookie's signature. */
export const keyedHash = (v: string) => createHmac("sha256", secret()).update(`limit:${v}`).digest("base64url");
const deviceSig = (body: string) => createHmac("sha256", secret()).update(`device:${body}`).digest("base64url");

/** This browser's id and the logins it has signed in to. It proves nothing else: it never signs anyone in. */
async function readDevice(): Promise<{ id: string; logins: string[] } | null> {
  const [body, sig] = ((await cookies()).get(DEVICE_COOKIE)?.value ?? "").split(".");
  if (!body || !sig || !safeEqual(sig, deviceSig(body))) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString()) as { id: string; logins: string[] };
  } catch {
    return null;
  }
}
/** The device id when this browser has signed in to that login before, otherwise null. */
export async function knownDevice(login: string): Promise<string | null> {
  const d = await readDevice();
  return d?.logins.includes(login) ? d.id : null;
}
/** Kept after signing out, so the owner's own phone is recognised next time. */
export async function rememberDevice(login: string) {
  const d = await readDevice();
  const body = Buffer.from(
    JSON.stringify({ id: d?.id ?? randomBytes(16).toString("hex"), logins: [login, ...(d?.logins ?? []).filter((x) => x !== login)].slice(0, 10) }),
  ).toString("base64url");
  (await cookies()).set(DEVICE_COOKIE, `${body}.${deviceSig(body)}`, { httpOnly: true, secure: live(), sameSite: "lax", path: "/", maxAge: DEVICE_AGE });
}

// ---------------- who is signed in ----------------

export type Session =
  | { kind: "super"; gym: Gym | null } // gym = the gym the super admin has opened, if any
  | { kind: "user"; user: GymUser; gym: Gym };

/** May delete, and change settings and plan prices. The super admin may do so in any gym. */
export const isOwner = (session: Session) => session.kind === "super" || session.user.role === "owner";

/** Why a gym login was turned away, shown on the sign-in page. */
export type Blocked = "suspended" | "disabled" | null;

/** Read once per request. */
export const getSession = cache(async (): Promise<{ session: Session | null; blocked: Blocked }> => {
  const p = await readCookie();
  if (!p) return { session: null, blocked: null };
  // Asked together with the login's own row below, so it adds no waiting.
  const ended = isSessionEnded(sessionId(p));
  ended.catch(() => undefined); // awaited below; this only stops a stray warning when we return early
  if (p.k === "s") {
    if (!authConfigured() || p.v !== superVersion()) return { session: null, blocked: null };
    const [gym, over] = await Promise.all([p.g ? getGymRow(p.g) : null, ended]);
    return { session: over ? null : { kind: "super", gym }, blocked: null };
  }
  const [user, over] = await Promise.all([getUser(p.u), ended]);
  if (over || !user || user.session_version !== p.v) return { session: null, blocked: null };
  if (!user.active) return { session: null, blocked: "disabled" };
  const gym = await getGymRow(user.gym_id);
  if (!gym) return { session: null, blocked: null };
  if (gym.status !== "active") return { session: null, blocked: "suspended" };
  return { session: { kind: "user", user, gym }, blocked: null };
});

/** The super admin opens a gym (to set it up or help the owner), or goes back to the gym list. */
export async function setOpenGym(gymId: string | null) {
  const p = await readCookie();
  await write({ k: "s", v: superVersion(), g: gymId, s: p ? sessionId(p) : newSessionId(), e: expiry() });
}

/** For gym pages: the signed-in gym, or off to the right page. */
export async function requireGym(): Promise<{ gym: Gym; session: Session }> {
  const { session, blocked } = await getSession();
  if (!session) redirect(blocked ? `/login?blocked=${blocked}` : "/login");
  if (!session.gym) redirect("/admin");
  return { gym: session.gym, session };
}

/** For the super admin's pages. A gym login is sent to its own gym. */
export async function requireSuper() {
  const { session } = await getSession();
  if (!session) redirect("/login");
  if (session.kind !== "super") redirect("/");
  return session;
}

/** For actions and API routes: the gym to act on, or null when signed out. */
export async function currentGym(): Promise<Gym | null> {
  return (await getSession()).session?.gym ?? null;
}

export async function isSuper(): Promise<boolean> {
  return (await getSession()).session?.kind === "super";
}
