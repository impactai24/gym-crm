"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession, hashPassword, isSuper, setOpenGym } from "./auth";
import { bad, cleanPassword, Invalid, text } from "./checks";
import { addDays, isIsoDate, planEnd, todayIST } from "./dates";
import { isValidPhone, normalizePhone } from "./phone";
import { clearLoginTries, deleteGym, deleteUser, findUserByPhone, getGymRow, getUser, insertGym, insertUser, listUsers, updateGym, updateUser } from "./store";
import { GYM_DEFAULTS, type Gym, type GymUser, type Role } from "./types";
import type { Result } from "./actions";

/*
 * The super admin's actions: add and edit gyms, their logins, and their subscription.
 * Every one of them first checks the super admin is the one signed in.
 */

async function admin<T extends object>(fn: () => Promise<T>): Promise<Result<T>> {
  if (!(await isSuper())) return { ok: false, error: "Only the super admin can do this. Sign in again." };
  try {
    const out = await fn();
    revalidatePath("/", "layout");
    return { ok: true, ...out };
  } catch (e) {
    if (e instanceof Invalid) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: e instanceof Error ? e.message : "Something went wrong. Try again." };
  }
}

function phone(v: unknown, label: string, required = true): string {
  const p = normalizePhone(v);
  if (!p && !required) return "";
  if (!isValidPhone(p)) bad(`${label}: enter a 10-digit mobile number.`);
  return p;
}

export interface GymInput {
  name: string;
  city: string;
  address: string;
  phone: string;
  whatsapp_phone: string;
  paid_till: string;
  admin_notes: string;
}

function cleanGym(input: GymInput) {
  const name = text(input.name, 80);
  if (!name) bad("Enter the gym name.");
  const paid_till = input.paid_till ? (isIsoDate(input.paid_till) ? input.paid_till : bad("Paid till: pick a valid date.")) : null;
  if (paid_till && (paid_till < "2000-01-01" || paid_till > "2100-12-31")) bad("Paid till: check the year.");
  return {
    name,
    city: text(input.city, 60),
    address: text(input.address),
    phone: phone(input.phone, "Gym phone", false),
    whatsapp_phone: phone(input.whatsapp_phone, "WhatsApp number"),
    paid_till,
    admin_notes: text(input.admin_notes, 1000),
  };
}

export interface LoginInput {
  name: string;
  phone: string;
  password: string;
}

async function cleanLogin(input: LoginInput) {
  const name = text(input.name, 80);
  if (!name) bad("Enter the person's name.");
  const p = phone(input.phone, "Login mobile number");
  const taken = await findUserByPhone(p);
  if (taken) {
    const g = await getGymRow(taken.gym_id);
    bad(`${p} already signs in to ${g?.name ?? "another gym"}. Each login needs its own number.`);
  }
  return { name, phone: p, password_hash: await hashPassword(cleanPassword(input.password)) };
}

const cleanRole = (v: unknown): Role => (v === "owner" ? "owner" : "manager");

const loginRow = (gymId: string, l: Awaited<ReturnType<typeof cleanLogin>>, role: Role) => ({
  gym_id: gymId,
  ...l,
  role,
  active: true,
  session_version: 1,
  last_login_at: null,
});

// ---------------- gyms ----------------

/** A new gym with its owner's login, in one step. */
export async function createGymAction(gymInput: GymInput, owner: LoginInput): Promise<Result<{ gymId: string }>> {
  return admin(async () => {
    const gym = cleanGym(gymInput);
    const login = await cleanLogin(owner);
    const saved = await insertGym({ ...GYM_DEFAULTS, ...gym });
    try {
      await insertUser(loginRow(saved.id, login, "owner"));
    } catch (e) {
      // No half-made gym: without its login, take the gym back out.
      await deleteGym(saved.id);
      throw e;
    }
    return { gymId: saved.id };
  });
}

export async function updateGymAction(id: string, input: GymInput): Promise<Result> {
  return admin(async () => {
    await updateGym(id, cleanGym(input));
    return {};
  });
}

/** Suspended gyms can't sign in (anyone signed in is sent out on their next tap). Data is kept. */
export async function setGymStatusAction(id: string, status: Gym["status"]): Promise<Result> {
  return admin(async () => {
    if (status !== "active" && status !== "suspended") bad("Unknown status.");
    await updateGym(id, { status });
    return {};
  });
}

/** Adds months to the subscription: from the paid-till date if it hasn't passed, otherwise from today. */
export async function extendGymAction(id: string, months: number): Promise<Result<{ paidTill: string }>> {
  return admin(async () => {
    if (![1, 3, 6, 12].includes(months)) bad("Choose 1, 3, 6 or 12 months.");
    const gym = await getGymRow(id);
    if (!gym) bad("Gym not found.");
    const today = todayIST();
    const from = gym!.paid_till && gym!.paid_till >= today ? addDays(gym!.paid_till, 1) : today;
    const paidTill = planEnd(from, months, "month");
    await updateGym(id, { paid_till: paidTill });
    return { paidTill };
  });
}

/** Deletes the gym and everything in it. The exact gym name must be typed, as a guard against slips. */
export async function deleteGymAction(id: string, typedName: string): Promise<Result> {
  const res = await admin(async () => {
    const gym = await getGymRow(id);
    if (!gym) bad("Gym not found.");
    if (text(typedName, 80) !== gym!.name) bad(`Type the gym name exactly (${gym!.name}) to delete it.`);
    await deleteGym(id);
    const { session } = await getSession();
    if (session?.kind === "super" && session.gym?.id === id) await setOpenGym(null);
    return {};
  });
  return res;
}

/** The super admin opens a gym to set it up or help the owner. */
export async function openGymAction(id: string) {
  if (!(await isSuper())) redirect("/login");
  if (!(await getGymRow(id))) redirect("/admin");
  await setOpenGym(id);
  redirect("/");
}

export async function closeGymAction() {
  if (!(await isSuper())) redirect("/login");
  const { session } = await getSession();
  const was = session?.kind === "super" ? session.gym?.id : null;
  await setOpenGym(null);
  redirect(was ? `/admin/gyms/${was}` : "/admin");
}

// ---------------- logins ----------------

export async function addLoginAction(gymId: string, input: LoginInput & { role: Role }): Promise<Result> {
  return admin(async () => {
    if (!(await getGymRow(gymId))) bad("Gym not found.");
    await insertUser(loginRow(gymId, await cleanLogin(input), cleanRole(input.role)));
    return {};
  });
}

/** New password for a login; it is signed out everywhere and any lock from wrong tries is lifted. */
export async function resetPasswordAction(userId: string, password: string): Promise<Result> {
  return admin(async () => {
    const user = await getUser(userId);
    if (!user) bad("Login not found.");
    await updateUser(userId, {
      password_hash: await hashPassword(cleanPassword(password)),
      session_version: user!.session_version + 1,
    });
    await clearLoginTries(userId);
    return {};
  });
}

/** Every gym keeps an owner, or nobody there could change its settings. */
async function otherOwner(user: GymUser) {
  return (await listUsers(user.gym_id)).some((u) => u.id !== user.id && u.role === "owner");
}

/** Owner or manager. It counts from that person's next tap. */
export async function setLoginRoleAction(userId: string, role: Role): Promise<Result> {
  return admin(async () => {
    const user = await getUser(userId);
    if (!user) bad("Login not found.");
    const next = cleanRole(role);
    if (next === "manager" && !(await otherOwner(user!))) bad("This is the gym's only owner. Make someone else an owner first.");
    await updateUser(userId, { role: next });
    return {};
  });
}

export async function setLoginActiveAction(userId: string, active: boolean): Promise<Result> {
  return admin(async () => {
    const user = await getUser(userId);
    if (!user) bad("Login not found.");
    await updateUser(userId, { active, session_version: active ? user!.session_version : user!.session_version + 1 });
    return {};
  });
}

export async function deleteLoginAction(userId: string): Promise<Result> {
  return admin(async () => {
    const user: GymUser | null = await getUser(userId);
    if (!user) bad("Login not found.");
    const others = (await listUsers(user!.gym_id)).filter((u) => u.id !== userId);
    if (others.length === 0) bad("This is the gym's only login. Add another login first, or turn this one off.");
    if (user!.role === "owner" && !(await otherOwner(user!))) bad("This is the gym's only owner. Make someone else an owner first.");
    await deleteUser(userId);
    return {};
  });
}
