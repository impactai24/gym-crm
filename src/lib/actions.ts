"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  authProblem,
  checkSuperPassword,
  currentGym,
  getSession,
  hashPassword,
  isOwner,
  isSuperEmail,
  rememberDevice,
  signInSuper,
  signInUser,
  signOut,
  verifyPassword,
  type Session,
} from "./auth";
import { bad, cleanPassword, Invalid, text } from "./checks";
import { loadGym, type GymData } from "./data";
import { addDays, diffDays, extraDays, fmtDate, isIsoDate, planEnd, todayIST } from "./dates";
import { toRupees } from "./money";
import { isValidPhone, normalizePhone } from "./phone";
import { countTry, LOCK_AFTER, LOCK_MINUTES, SUPER_LOGIN } from "./login-limit";
import { deletePhoto, findUserByPhone, getGymRow, gymStore, nextReceiptNo, photoName, savePhoto, updateGym, updateUser, type GymStore } from "./store";
import {
  DEFAULT_TEMPLATES,
  EXPENSE_CATEGORIES,
  PAY_MODES,
  type Attendance,
  type DeletedPayment,
  type Enquiry,
  type Expense,
  type PlanChange,
  type Gym,
  type Gender,
  type Member,
  type Membership,
  type PayMode,
  type Payment,
  type Plan,
  type ReminderKind,
} from "./types";

/*
 * Every change to a gym's data goes through here. Each action finds the signed-in gym, checks the
 * values, saves through gymStore (which only ever touches that gym's rows) and refreshes every screen.
 * Ids sent from the browser are always looked up inside the gym first, so another gym's id does nothing.
 */

export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };


interface Ctx {
  gym: Gym;
  session: Session;
  db: GymStore;
  /** This gym's members, plans, payments... */
  load: () => Promise<GymData>;
}

async function guard<T extends object>(fn: (c: Ctx) => Promise<T>): Promise<Result<T>> {
  const { session } = await getSession();
  const gym = session?.gym;
  if (!gym) return { ok: false, error: "You are signed out. Refresh the page and sign in again." };
  try {
    const out = await fn({ gym, session, db: gymStore(gym.id), load: () => loadGym(gym.id) });
    revalidatePath("/", "layout");
    return { ok: true, ...out };
  } catch (e) {
    if (e instanceof Invalid) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: e instanceof Error ? e.message : "Something went wrong. Try again." };
  }
}

/** Deleting, settings and plan prices are the owner's (or the super admin's), not a manager's. */
function ownerOnly(c: Ctx) {
  if (!isOwner(c.session)) bad("Only the gym's owner can do this.");
}

function rupees(v: unknown, label: string): number {
  const n = toRupees(v);
  if (Number.isNaN(n)) bad(`${label}: enter a whole amount in rupees.`);
  if (n > 10_000_000) bad(`${label} is too large.`);
  return n;
}
/** A price must be typed in: an empty box is a slip, not a free plan. */
function price(v: unknown, label: string): number {
  if (!String(v ?? "").trim()) bad(`${label}: enter the price. Type 0 if it is free.`);
  return rupees(v, label);
}
/** A real date within sensible limits, so a slip like the year 0202 is caught before it is saved. */
function date(v: unknown, label: string, { min = "2000-01-01", max = "2100-12-31" } = {}): string {
  if (!isIsoDate(v)) bad(`${label}: pick a valid date.`);
  const d = v as string;
  if (d < min || d > max) bad(`${label}: check the year.`);
  return d;
}

// ---------------- sign in ----------------

// One answer for a wrong password, an unknown number and a locked login, so it never tells which numbers have a login.
const WRONG = `Wrong mobile number, email or password. After ${LOCK_AFTER} wrong tries, sign-in is locked for ${LOCK_MINUTES} minutes.`;
let dummyHash: Promise<string> | null = null;
/** Takes as long as a real password check, so the time taken tells nothing either. */
const pretendCheck = async (password: string) => void (await verifyPassword(password, await (dummyHash ??= hashPassword("not-a-real-password"))));

export interface LoginState {
  error: string;
  /** Kept so the mobile number or email stays typed in after a wrong password. */
  login: string;
}

export async function loginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  const typed = String(form.get("login") ?? "").trim().slice(0, 254);
  const fail = (error: string): LoginState => ({ error, login: typed });
  if (authProblem()) return fail("The server is not set up yet. Ask your Gym Manager admin.");
  const password = String(form.get("password") ?? "").slice(0, 200);
  const isEmail = typed.includes("@");
  const phone = isEmail ? "" : normalizePhone(typed);
  if ((!isEmail && !isValidPhone(phone)) || !password) return fail("Enter your 10-digit mobile number (or email) and password.");

  let home: string;
  try {
    const result = await checkLogin(typed, isEmail, phone, password);
    if ("error" in result) return fail(result.error);
    home = result.home;
  } catch (e) {
    // The database could not be reached or needs an update: say so instead of showing a broken page.
    console.error(e);
    return fail(e instanceof Error ? e.message : "Something went wrong. Try again.");
  }
  redirect(home);
}

async function checkLogin(typed: string, isEmail: boolean, phone: string, password: string): Promise<{ home: string } | { error: string }> {
  const fail = (error: string) => ({ error });
  if (isSuperEmail(typed)) {
    const { allowed, passed } = await countTry(SUPER_LOGIN);
    await pretendCheck(password);
    if (!allowed || !checkSuperPassword(password)) return fail(WRONG);
    await passed();
    await signInSuper();
    await rememberDevice(SUPER_LOGIN);
    return { home: "/admin" };
  }

  // Only the super admin signs in with an email; gym logins use their mobile number.
  const user = isEmail ? null : await findUserByPhone(phone);
  if (!user) {
    await pretendCheck(password);
    return fail(WRONG);
  }
  const { allowed, passed } = await countTry(user.id);
  if (!allowed) {
    await pretendCheck(password);
    return fail(WRONG);
  }
  if (!(await verifyPassword(password, user.password_hash))) return fail(WRONG);
  if (!user.active) return fail("This login has been turned off. Contact your Gym Manager admin.");
  const gym = await getGymRow(user.gym_id);
  if (!gym || gym.status !== "active") return fail("This gym's account is paused. Contact your Gym Manager admin.");
  await passed();
  await updateUser(user.id, { last_login_at: new Date().toISOString() });
  await signInUser(user);
  await rememberDevice(user.id);
  return { home: "/" };
}

export async function logoutAction() {
  // This phone is signed out either way; the server's note only matters for copies of the cookie.
  await signOut().catch((e) => console.error("Could not end the session on the server", e));
  redirect("/login");
}

/** A gym login changes its own password. Every other phone signed in with it is signed out. */
export async function changePasswordAction(current: string, next: string): Promise<Result> {
  const { session } = await getSession();
  if (!session) return { ok: false, error: "You are signed out. Refresh the page and sign in again." };
  if (session.kind !== "user") return { ok: false, error: "The super admin password is set on the server (SUPER_ADMIN_PASSWORD)." };
  try {
    if (!(await verifyPassword(current, session.user.password_hash))) bad("Current password is wrong.");
    const password = cleanPassword(next);
    const user = await updateUser(session.user.id, { password_hash: await hashPassword(password), session_version: session.user.session_version + 1 });
    await signInUser(user);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Something went wrong. Try again." };
  }
}

// ---------------- members ----------------

export interface MemberInput {
  name: string;
  phone: string;
  gender: Gender;
  dob: string;
  address: string;
  emergency_phone: string;
  notes: string;
  joined_on: string;
}

async function cleanMember(c: Ctx, input: MemberInput, selfId?: string) {
  const name = text(input.name, 80);
  if (!name) bad("Enter the member's name.");
  const phone = normalizePhone(input.phone);
  if (!isValidPhone(phone)) bad("Enter a 10-digit mobile number.");
  const { members } = await c.load();
  const same = members.find((m) => m.phone === phone && m.id !== selfId);
  if (same) bad(`${phone} already belongs to ${same.name}. Open their profile to renew instead.`);
  const emergency = input.emergency_phone ? normalizePhone(input.emergency_phone) : "";
  if (emergency && !isValidPhone(emergency)) bad("Emergency number: enter 10 digits or leave it empty.");
  const gender: Gender = (["male", "female", "other"] as const).includes(input.gender as never) ? input.gender : "";
  return {
    name,
    phone,
    gender,
    dob: input.dob ? date(input.dob, "Date of birth", { min: "1900-01-01", max: todayIST() }) : null,
    address: text(input.address),
    emergency_phone: emergency,
    notes: text(input.notes, 1000),
    joined_on: date(input.joined_on || todayIST(), "Joining date"),
  };
}

/** Who already has this number (the admission form warns before a duplicate is made). */
export async function findByPhoneAction(phone: string): Promise<{ id: string; name: string } | null> {
  const gym = await currentGym();
  if (!gym) return null;
  const p = normalizePhone(phone);
  if (!isValidPhone(p)) return null;
  const m = (await loadGym(gym.id)).members.find((x) => x.phone === p);
  return m ? { id: m.id, name: m.name } : null;
}

export interface MembershipInput {
  plan_id: string;
  quantity: number;
  start_date: string;
  end_date: string;
  final_price: number | string;
  admission_fee: number | string;
  notes: string;
}

export interface PaymentInput {
  amount: number | string;
  mode: PayMode;
  paid_on: string;
  note: string;
}

async function cleanMembership(c: Ctx, input: MembershipInput) {
  const { plans } = await c.load();
  const plan = plans.find((p) => p.id === input.plan_id);
  if (!plan) bad("Choose a plan.");
  const quantity = Number(input.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 24) bad("Plan count must be between 1 and 24.");
  const start_date = date(input.start_date, "Start date");
  const end_date = date(input.end_date, "Valid till");
  if (end_date < start_date) bad("'Valid till' cannot be before the start date.");
  return {
    plan_id: plan!.id,
    plan_name: quantity > 1 ? `${plan!.name} × ${quantity}` : plan!.name,
    quantity,
    start_date,
    end_date,
    list_price: plan!.price * quantity,
    final_price: price(input.final_price, "Final price"),
    admission_fee: rupees(input.admission_fee, "Admission fee"),
    notes: text(input.notes, 500),
  };
}

function cleanPayment(input: PaymentInput, due: number) {
  const amount = rupees(input.amount, "Amount received");
  if (amount > due) bad(`Amount received (₹${amount}) is more than the amount due (₹${due}).`);
  const mode = PAY_MODES.some((m) => m.value === input.mode) ? input.mode : "cash";
  const paid_on = date(input.paid_on, "Payment date");
  // Money is counted on the day it came in, so every screen's totals agree.
  if (paid_on > todayIST()) bad("Payment date cannot be after today.");
  return { amount, mode, paid_on, note: text(input.note, 200) };
}

/**
 * Receipt numbers only go up, per gym: a deleted payment's number is never given to anyone else.
 * The gym's counter hands out each number once, even when two payments are saved at the same moment.
 */
async function recordPayment(c: Ctx, memberId: string, membershipId: string, p: ReturnType<typeof cleanPayment>): Promise<Payment | null> {
  if (p.amount <= 0) return null;
  for (let attempt = 0; ; attempt++) {
    const receipt_no = await nextReceiptNo(c.gym.id);
    try {
      return await c.db.insert<Payment>("gym_payments", { member_id: memberId, membership_id: membershipId, ...p, receipt_no });
    } catch (e) {
      if (attempt >= 2 || !(e instanceof Error && e.message === "This already exists.")) throw e;
      // The counter was behind the receipts already saved (it should never be): move it past them and try again.
      const highest = (await c.db.all<Payment>("gym_payments")).reduce((n, x) => Math.max(n, x.receipt_no), 0);
      if (highest >= receipt_no) await updateGym(c.gym.id, { last_receipt_no: highest });
    }
  }
}

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
function imageKind(b: Buffer): { ext: string; type: string } | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: "png", type: "image/png" };
  if (b.length > 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return { ext: "webp", type: "image/webp" };
  return null;
}

async function storePhoto(c: Ctx, member: Member, file: FormDataEntryValue | null): Promise<string | null> {
  if (!(file instanceof File) || file.size === 0) return null;
  if (!PHOTO_TYPES.includes(file.type)) bad("Photo must be a JPG, PNG or WebP image.");
  if (file.size > 3 * 1024 * 1024) bad("Photo is larger than 3 MB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  // Trust the file's first bytes, not the label the browser sent.
  const kind = imageKind(bytes);
  if (!kind) bad("Photo must be a JPG, PNG or WebP image.");
  const name = photoName(c.gym.id, member.id, kind!.ext);
  await savePhoto(name, bytes, kind!.type);
  await c.db.update<Member>("gym_members", member.id, { photo_path: name });
  if (member.photo_path) await deletePhoto(member.photo_path).catch(() => undefined);
  return name;
}

/** Takes back a half-saved admission (the plan or payment could not be saved). Best effort. */
async function undoMember(c: Ctx, memberId: string) {
  try {
    await c.db.removeWhere("gym_payments", "member_id", memberId);
    await c.db.removeWhere("gym_memberships", "member_id", memberId);
    await c.db.remove("gym_members", memberId);
  } catch (e) {
    console.error("Could not undo a half-saved admission", e);
  }
}

/** New admission: member + first membership + first payment (+ photo), from one form. */
export async function createAdmissionAction(form: FormData): Promise<Result<{ memberId: string; paymentId: string | null }>> {
  return guard(async (c) => {
    const raw = JSON.parse(String(form.get("data") ?? "{}")) as { member: MemberInput; membership: MembershipInput; payment: PaymentInput };
    const member = await cleanMember(c, raw.member);
    const membership = await cleanMembership(c, raw.membership);
    const payment = cleanPayment(raw.payment, membership.final_price + membership.admission_fee);
    const photo = form.get("photo");
    if (photo instanceof File && photo.size > 0 && !PHOTO_TYPES.includes(photo.type)) bad("Photo must be a JPG, PNG or WebP image.");

    const saved = await c.db.insert<Member>("gym_members", { ...member, photo_path: null, left_on: null });
    let pay: Payment | null;
    try {
      const ms = await c.db.insert<Membership>("gym_memberships", { member_id: saved.id, ...membership, kind: "new" });
      pay = await recordPayment(c, saved.id, ms.id, payment);
    } catch (e) {
      // All or nothing: a member without their plan or payment would block saving the form again.
      await undoMember(c, saved.id);
      throw e;
    }
    // Someone who had enquired has now joined: their enquiry closes by itself.
    for (const e of (await c.load()).enquiries.filter((x) => x.phone === saved.phone && x.status !== "joined")) {
      await c.db.update<Enquiry>("gym_enquiries", e.id, { status: "joined", follow_up_on: null }).catch((x) => console.error("Could not close the enquiry", x));
    }
    try {
      await storePhoto(c, saved, photo);
    } catch (e) {
      // The member is saved; only the photo failed. Say so instead of losing the admission.
      return { memberId: saved.id, paymentId: pay?.id ?? null, photoError: e instanceof Error ? e.message : "Photo was not saved." };
    }
    return { memberId: saved.id, paymentId: pay?.id ?? null };
  });
}

export async function updateMemberAction(id: string, input: MemberInput): Promise<Result> {
  return guard(async (c) => {
    await c.db.update<Member>("gym_members", id, await cleanMember(c, input, id));
    return {};
  });
}

export async function uploadPhotoAction(memberId: string, form: FormData): Promise<Result> {
  return guard(async (c) => {
    const member = (await c.load()).members.find((m) => m.id === memberId);
    if (!member) bad("Member not found.");
    if (!(await storePhoto(c, member!, form.get("photo")))) bad("Choose a photo first.");
    return {};
  });
}

export async function removePhotoAction(memberId: string): Promise<Result> {
  return guard(async (c) => {
    const member = (await c.load()).members.find((m) => m.id === memberId);
    if (!member) bad("Member not found.");
    if (member!.photo_path) await deletePhoto(member!.photo_path).catch(() => undefined);
    await c.db.update<Member>("gym_members", memberId, { photo_path: null });
    return {};
  });
}

/** "Left the gym" hides a member from reminders and dues lists without deleting their history. */
export async function setLeftAction(memberId: string, left: boolean): Promise<Result> {
  return guard(async (c) => {
    await c.db.update<Member>("gym_members", memberId, { left_on: left ? todayIST() : null });
    return {};
  });
}

/**
 * Deletes payments and keeps a note of each: what it was and who deleted it. The note is saved first, so
 * a payment can never disappear without one; if the delete then fails, the notes of payments still there go again.
 */
async function noteDeleted(c: Ctx, payments: Payment[], deleted_with: DeletedPayment["deleted_with"], remove: () => Promise<void>) {
  const names = new Map((await c.load()).members.map((m) => [m.id, m.name]));
  const deleted_by = c.session.kind === "super" ? "Super admin" : c.session.user.name;
  const notes: DeletedPayment[] = [];
  try {
    for (const p of payments) {
      notes.push(
        await c.db.insert<DeletedPayment>("gym_deleted_payments", {
          receipt_no: p.receipt_no,
          amount: p.amount,
          mode: p.mode,
          paid_on: p.paid_on,
          member_name: names.get(p.member_id) ?? "",
          deleted_with,
          deleted_by,
        }),
      );
    }
    await remove();
  } catch (e) {
    try {
      const left = new Set((await c.db.all<Payment>("gym_payments")).map((p) => p.receipt_no));
      for (const n of notes) if (left.has(n.receipt_no)) await c.db.remove("gym_deleted_payments", n.id);
    } catch (x) {
      console.error("Could not take back the note of a deleted payment", x);
    }
    throw e;
  }
}

export async function deleteMemberAction(memberId: string): Promise<Result> {
  return guard(async (c) => {
    ownerOnly(c);
    const { members, payments } = await c.load();
    const member = members.find((m) => m.id === memberId);
    if (!member) bad("Member not found.");
    await noteDeleted(c, payments.filter((p) => p.member_id === memberId), "member", async () => {
      // Supabase removes these through "on delete cascade"; the local file needs it done by hand.
      await c.db.removeWhere("gym_attendance", "member_id", memberId);
      await c.db.removeWhere("gym_plan_changes", "member_id", memberId);
      await c.db.removeWhere("gym_reminders", "member_id", memberId);
      await c.db.removeWhere("gym_payments", "member_id", memberId);
      await c.db.removeWhere("gym_memberships", "member_id", memberId);
      await c.db.remove("gym_members", memberId);
    });
    if (member!.photo_path) await deletePhoto(member!.photo_path).catch(() => undefined);
    return {};
  });
}

// ---------------- memberships & payments ----------------

export async function renewAction(memberId: string, ms: MembershipInput, pay: PaymentInput): Promise<Result<{ paymentId: string | null }>> {
  return guard(async (c) => {
    const { members } = await c.load();
    if (!members.some((m) => m.id === memberId)) bad("Member not found.");
    const membership = await cleanMembership(c, ms);
    const payment = cleanPayment(pay, membership.final_price + membership.admission_fee);
    const saved = await c.db.insert<Membership>("gym_memberships", { member_id: memberId, ...membership, kind: "renewal" });
    let p: Payment | null;
    try {
      p = await recordPayment(c, memberId, saved.id, payment);
    } catch (e) {
      // All or nothing: without its payment the renewal is taken back, so pressing Save again does not make two.
      await c.db.remove("gym_memberships", saved.id).catch((x) => console.error("Could not undo a half-saved renewal", x));
      throw e;
    }
    // Renewing brings a member back if they had been marked as left.
    await c.db.update<Member>("gym_members", memberId, { left_on: null });
    return { paymentId: p?.id ?? null };
  });
}

export interface MembershipEdit {
  start_date: string;
  end_date: string;
  final_price: number | string;
  admission_fee: number | string;
  notes: string;
}

export async function updateMembershipAction(id: string, input: MembershipEdit): Promise<Result> {
  return guard(async (c) => {
    const { memberships, payments } = await c.load();
    const ms = memberships.find((m) => m.id === id);
    if (!ms) bad("Membership not found.");
    const start_date = date(input.start_date, "Start date");
    const end_date = date(input.end_date, "Valid till");
    if (end_date < start_date) bad("'Valid till' cannot be before the start date.");
    const final_price = price(input.final_price, "Final price");
    const admission_fee = rupees(input.admission_fee, "Admission fee");
    const paid = payments.filter((p) => p.membership_id === id).reduce((n, p) => n + p.amount, 0);
    if (final_price + admission_fee < paid) bad(`₹${paid} is already paid for this plan, so the total cannot be less than that.`);
    await c.db.update<Membership>("gym_memberships", id, { start_date, end_date, final_price, admission_fee, notes: text(input.notes, 500) });
    return {};
  });
}

export async function deleteMembershipAction(id: string): Promise<Result> {
  return guard(async (c) => {
    ownerOnly(c);
    const { memberships, payments } = await c.load();
    if (!memberships.some((m) => m.id === id)) bad("Membership not found. It may have been deleted.");
    await noteDeleted(c, payments.filter((p) => p.membership_id === id), "plan", async () => {
      await c.db.removeWhere("gym_plan_changes", "membership_id", id);
      await c.db.removeWhere("gym_reminders", "membership_id", id);
      await c.db.removeWhere("gym_payments", "membership_id", id);
      await c.db.remove("gym_memberships", id);
    });
    return {};
  });
}

export async function addPaymentAction(membershipId: string, input: PaymentInput): Promise<Result<{ paymentId: string | null }>> {
  return guard(async (c) => {
    const { memberships, payments } = await c.load();
    const ms = memberships.find((m) => m.id === membershipId);
    if (!ms) bad("Membership not found.");
    const paid = payments.filter((p) => p.membership_id === membershipId).reduce((n, p) => n + p.amount, 0);
    const due = ms!.final_price + ms!.admission_fee - paid;
    if (due <= 0) bad("Nothing is due on this plan.");
    const payment = cleanPayment(input, due);
    if (payment.amount <= 0) bad("Enter the amount received.");
    const p = await recordPayment(c, ms!.member_id, ms!.id, payment);
    return { paymentId: p?.id ?? null };
  });
}

export async function deletePaymentAction(id: string): Promise<Result> {
  return guard(async (c) => {
    ownerOnly(c);
    const payment = (await c.load()).payments.find((p) => p.id === id);
    if (!payment) bad("Payment not found. It may have been deleted.");
    await noteDeleted(c, [payment!], "payment", () => c.db.remove("gym_payments", id));
    return {};
  });
}

export async function logReminderAction(memberId: string, membershipId: string | null, kind: ReminderKind): Promise<Result> {
  return guard(async (c) => {
    if (!["expiring", "expired", "dues", "receipt", "absent", "birthday"].includes(kind)) bad("Unknown reminder.");
    const { members, memberships } = await c.load();
    if (!members.some((m) => m.id === memberId)) bad("Member not found.");
    if (membershipId && !memberships.some((m) => m.id === membershipId && m.member_id === memberId)) bad("Membership not found.");
    const now = new Date().toISOString();
    await c.db.insert("gym_reminders", { member_id: memberId, membership_id: membershipId, kind, sent_at: now });
    return {};
  });
}

// ---------------- plans & settings ----------------

export interface PlanInput {
  name: string;
  duration_value: number | string;
  duration_unit: "day" | "month";
  price: number | string;
  active: boolean;
}

export async function savePlanAction(id: string | null, input: PlanInput): Promise<Result> {
  return guard(async (c) => {
    ownerOnly(c);
    const name = text(input.name, 60);
    if (!name) bad("Enter a plan name, e.g. 1 Month.");
    const duration_value = Number(input.duration_value);
    if (!Number.isInteger(duration_value) || duration_value < 1 || duration_value > 730) bad("Length must be a whole number (1 or more).");
    const duration_unit = input.duration_unit === "day" ? "day" : "month";
    const row = { name, duration_value, duration_unit, price: price(input.price, "Price"), active: Boolean(input.active) };
    if (id) await c.db.update<Plan>("gym_plans", id, row);
    else await c.db.insert<Plan>("gym_plans", row);
    return {};
  });
}

export async function deletePlanAction(id: string): Promise<Result> {
  return guard(async (c) => {
    ownerOnly(c);
    const { memberships } = await c.load();
    if (memberships.some((m) => m.plan_id === id)) bad("Members have used this plan, so it is kept for their history. Turn it off instead.");
    await c.db.remove("gym_plans", id);
    return {};
  });
}

export interface GymSettingsInput {
  name: string;
  phone: string;
  address: string;
  reminder_days: number | string;
  expiring_tpl: string;
  expired_tpl: string;
  dues_tpl: string;
  receipt_tpl: string;
  absent_tpl: string;
  birthday_tpl: string;
}

/** Turns attendance on or off for this gym. Marks already made are kept. */
export async function setAttendanceAction(on: boolean): Promise<Result> {
  return guard(async (c) => {
    ownerOnly(c);
    await updateGym(c.gym.id, { attendance_on: Boolean(on) });
    return {};
  });
}

/** The gym's own settings. The WhatsApp number, status and subscription are the super admin's, so not here. */
export async function saveSettingsAction(input: GymSettingsInput): Promise<Result> {
  return guard(async (c) => {
    ownerOnly(c);
    const name = text(input.name, 80);
    if (!name) bad("Enter the gym name.");
    const reminder_days = Number(input.reminder_days);
    if (!Number.isInteger(reminder_days) || reminder_days < 0 || reminder_days > 30) bad("Reminder days must be between 0 and 30.");
    const phone = input.phone ? normalizePhone(input.phone) : "";
    if (phone && !isValidPhone(phone)) bad("Gym phone: enter 10 digits or leave it empty.");
    await updateGym(c.gym.id, {
      name,
      phone,
      address: text(input.address),
      reminder_days,
      expiring_tpl: text(input.expiring_tpl, 1000) || DEFAULT_TEMPLATES.expiring_tpl,
      expired_tpl: text(input.expired_tpl, 1000) || DEFAULT_TEMPLATES.expired_tpl,
      dues_tpl: text(input.dues_tpl, 1000) || DEFAULT_TEMPLATES.dues_tpl,
      receipt_tpl: text(input.receipt_tpl, 1000) || DEFAULT_TEMPLATES.receipt_tpl,
      absent_tpl: text(input.absent_tpl, 1000) || DEFAULT_TEMPLATES.absent_tpl,
      birthday_tpl: text(input.birthday_tpl, 1000) || DEFAULT_TEMPLATES.birthday_tpl,
    });
    return {};
  });
}

// ---------------- attendance ----------------

/** How far back a forgotten day can still be marked. */
const MARK_BACK_DAYS = 60;

/** Marks a member as come on a day, or takes the mark back. Marking twice changes nothing. */
export async function markVisitAction(memberId: string, day: string, came: boolean): Promise<Result> {
  return guard(async (c) => {
    if (!c.gym.attendance_on) bad("Attendance is off. Turn it on in Settings first.");
    const today = todayIST();
    const d = date(day, "Day");
    if (d > today) bad("Attendance cannot be marked for a day that has not come yet.");
    if (d < addDays(today, -MARK_BACK_DAYS)) bad(`Attendance can be marked for the last ${MARK_BACK_DAYS} days only.`);
    const { members, visits } = await c.load();
    const member = members.find((m) => m.id === memberId);
    if (!member) bad("Member not found.");
    const mark = visits.find((v) => v.member_id === memberId && v.day === d);
    if (!came) {
      if (mark) await c.db.remove("gym_attendance", mark.id);
      return {};
    }
    if (member!.left_on) bad(`${member!.name} is marked as left. Mark them as back in the gym first.`);
    if (mark) return {};
    try {
      await c.db.insert<Attendance>("gym_attendance", { member_id: memberId, day: d });
    } catch (e) {
      // Two phones marked the same person at the same moment: that is still one visit.
      if (!(e instanceof Error && e.message === "This already exists.")) throw e;
    }
    return {};
  });
}

// ---------------- changing a plan after it is sold ----------------

const cleanDays = (v: unknown, max = 366) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > max) bad(`Days must be a whole number from 1 to ${max}.`);
  return n;
};

/** Moves a plan's end by `days`, and any plan waiting after it by the same, so there is no gap or overlap. */
async function moveEnd(c: Ctx, ms: Membership, days: number, later: Membership[]) {
  const new_end = addDays(ms.end_date, days);
  await c.db.update<Membership>("gym_memberships", ms.id, { end_date: new_end });
  for (const x of later) await c.db.update<Membership>("gym_memberships", x.id, { start_date: addDays(x.start_date, days), end_date: addDays(x.end_date, days) });
  return new_end;
}
const waitingAfter = (all: Membership[], ms: Membership) => all.filter((x) => x.member_id === ms.member_id && x.id !== ms.id && x.start_date > ms.end_date);

async function findPlan(c: Ctx, id: string) {
  const data = await c.load();
  const ms = data.memberships.find((m) => m.id === id);
  if (!ms) bad("Plan not found. It may have been deleted.");
  return { data, ms: ms!, later: waitingAfter(data.memberships, ms!) };
}

/** Adds days to a plan (+) or cuts them (-), and keeps a note of why. */
export async function changeDaysAction(membershipId: string, days: number, note: string): Promise<Result> {
  return guard(async (c) => {
    const n = Math.sign(days) * cleanDays(Math.abs(days));
    const { data, ms, later } = await findPlan(c, membershipId);
    if (n < 0) {
      const today = todayIST();
      // Ending a pause takes its unused days back, so cutting them first would take them twice.
      if (data.changes.some((x) => x.kind === "pause" && x.membership_id === ms.id && x.to_date! >= today)) bad("This plan has a pause that is not over yet. End or cancel the pause first, then cut days.");
      const earliest = ms.end_date >= today && ms.start_date <= today ? today : ms.start_date;
      const most = diffDays(earliest, ms.end_date);
      if (-n > most) bad(most > 0 ? `At most ${most} day${most === 1 ? "" : "s"} can be cut: the plan would then end on ${fmtDate(earliest)}.` : "This plan has no days left to cut.");
    }
    const new_end = await moveEnd(c, ms, n, later);
    await c.db.insert<PlanChange>("gym_plan_changes", { member_id: ms.member_id, membership_id: ms.id, kind: n > 0 ? "add" : "cut", days: n, from_date: null, to_date: null, old_end: ms.end_date, new_end, note: text(note, 200), batch: null });
    return {};
  });
}

/** Stops a plan for some days (travel, illness). The same number of days is added at the end. */
export async function pausePlanAction(membershipId: string, from: string, to: string, note: string): Promise<Result> {
  return guard(async (c) => {
    const { data, ms, later } = await findPlan(c, membershipId);
    const from_date = date(from, "Pause from");
    const to_date = date(to, "Pause till");
    if (to_date < from_date) bad("'Pause till' cannot be before 'Pause from'.");
    if (from_date < ms.start_date || from_date > ms.end_date) bad(`The pause must start while the plan is running (${fmtDate(ms.start_date)} to ${fmtDate(ms.end_date)}).`);
    const days = cleanDays(diffDays(from_date, to_date) + 1, 180);
    const clash = data.changes.find((x) => x.kind === "pause" && x.member_id === ms.member_id && x.from_date! <= to_date && x.to_date! >= from_date);
    if (clash) bad(`Already paused from ${fmtDate(clash.from_date)} to ${fmtDate(clash.to_date)}.`);
    const new_end = await moveEnd(c, ms, days, later);
    await c.db.insert<PlanChange>("gym_plan_changes", { member_id: ms.member_id, membership_id: ms.id, kind: "pause", days, from_date, to_date, old_end: ms.end_date, new_end, note: text(note, 200), batch: null });
    return {};
  });
}

/** Ends a pause today, or cancels one that has not started. The pause days that were not used come back off the end date. */
export async function resumePlanAction(changeId: string): Promise<Result> {
  return guard(async (c) => {
    const today = todayIST();
    const { changes } = await c.load();
    const p = changes.find((x) => x.id === changeId && x.kind === "pause");
    if (!p) bad("Pause not found.");
    if (p!.to_date! < today) bad("This pause is already over.");
    const { ms, later } = await findPlan(c, p!.membership_id);
    const unused = p!.from_date! >= today ? p!.days : diffDays(today, p!.to_date!) + 1;
    // If the dates were edited by hand meanwhile, never move the end before today or before the plan's start.
    const floor = [ms.end_date, ms.start_date > today ? ms.start_date : today].sort()[0]!;
    const new_end = await moveEnd(c, ms, -Math.min(unused, diffDays(floor, ms.end_date)), later);
    if (unused >= p!.days) await c.db.remove("gym_plan_changes", p!.id);
    else await c.db.update<PlanChange>("gym_plan_changes", p!.id, { days: p!.days - unused, to_date: addDays(today, -1), new_end });
    return {};
  });
}

/** Moves a member to a bigger or smaller plan, from the same start date. What they paid stays; the rest shows as due. */
export async function switchPlanAction(membershipId: string, planId: string, finalPrice: number | string, note: string, keepExtra = true): Promise<Result> {
  return guard(async (c) => {
    const { data, ms, later } = await findPlan(c, membershipId);
    const plan = data.plans.find((p) => p.id === planId);
    if (!plan) bad("Choose a plan.");
    if (plan!.id === ms.plan_id && ms.quantity === 1) bad(`${ms.plan_name} is already their plan.`);
    const final_price = price(finalPrice, "Final price");
    const paid = data.payments.filter((p) => p.membership_id === ms.id).reduce((n, p) => n + p.amount, 0);
    if (final_price + ms.admission_fee < paid) bad(`₹${paid} is already paid for this plan, so the new total cannot be less than that.`);
    // Days added, cut or paused earlier still count on the new plan.
    const moved = data.changes.filter((x) => x.membership_id === ms.id && x.kind !== "switch").reduce((n, x) => n + x.days, 0);
    // So do free days given when it was sold, unless the owner chose to drop them.
    const extra = keepExtra ? extraDays(ms, data.plans.find((p) => p.id === ms.plan_id), moved) : 0;
    const new_end = addDays(planEnd(ms.start_date, plan!.duration_value, plan!.duration_unit), moved + extra);
    if (new_end < ms.start_date) bad("This plan is too short after the days already cut.");
    const days = diffDays(ms.end_date, new_end);
    await c.db.update<Membership>("gym_memberships", ms.id, { plan_id: plan!.id, plan_name: plan!.name, quantity: 1, end_date: new_end, list_price: plan!.price, final_price });
    for (const x of later) await c.db.update<Membership>("gym_memberships", x.id, { start_date: addDays(x.start_date, days), end_date: addDays(x.end_date, days) });
    await c.db.insert<PlanChange>("gym_plan_changes", { member_id: ms.member_id, membership_id: ms.id, kind: "switch", days, from_date: null, to_date: null, old_end: ms.end_date, new_end, note: text([`${ms.plan_name} to ${plan!.name}`, text(note, 150)].filter(Boolean).join(". "), 200), batch: null });
    return {};
  });
}

/** How long after a failed "add days to everyone" the next try finishes it instead of starting over. */
const RESUME_MINUTES = 60;

/**
 * The gym was closed: adds the same days to every member with a running plan. If it stops partway (the internet
 * drops), doing it again with the same days and reason finishes the rest, and nobody gets the days twice.
 */
export async function addDaysToAllAction(days: number, note: string, batch: string): Promise<Result<{ count: number }>> {
  return guard(async (c) => {
    const n = cleanDays(days, 60);
    const reason = text(note, 200);
    let key = text(batch, 60);
    if (!key) bad("Close this and try again.");
    const today = todayIST();
    const { members, memberships, changes } = await c.load();
    const present = new Set(members.filter((m) => !m.left_on).map((m) => m.id));

    // Per member, the running plan that ends last: that is their "valid till". Plans that start later move along.
    const running = new Map<string, Membership>();
    for (const ms of memberships) {
      if (!present.has(ms.member_id) || ms.start_date > today || ms.end_date < today) continue;
      const other = running.get(ms.member_id);
      if (!other || ms.end_date > other.end_date) running.set(ms.member_id, ms);
    }

    // An earlier try that did not reach everyone: carry on with it.
    const since = Date.now() - RESUME_MINUTES * 60_000;
    const last = changes.filter((x) => x.batch && x.days === n && x.note === reason && Date.parse(x.created_at) > since).at(-1);
    if (last && last.batch !== key) {
      const rows = changes.filter((x) => x.batch === last.batch);
      const began = Math.min(...rows.map((x) => Date.parse(x.created_at)));
      const got = new Map(rows.map((x) => [x.member_id, x]));
      const unfinished = [...running.values()].some((ms) => Date.parse(ms.created_at) < began && (!got.has(ms.member_id) || isHalfDone(got.get(ms.member_id)!, ms)));
      if (unfinished) key = last.batch!;
    }

    const noted = new Map(changes.filter((x) => x.batch === key).map((x) => [x.member_id, x]));
    const todo = [...running.values()].filter((ms) => !noted.has(ms.member_id) || isHalfDone(noted.get(ms.member_id)!, ms));
    const giveDays = async (ms: Membership) => {
      // The note goes in first: a stop between the two is then seen, and finished, by the next try.
      if (!noted.has(ms.member_id)) {
        await c.db.insert<PlanChange>("gym_plan_changes", { member_id: ms.member_id, membership_id: ms.id, kind: "add", days: n, from_date: null, to_date: null, old_end: ms.end_date, new_end: addDays(ms.end_date, n), note: reason, batch: key });
      }
      await moveEnd(c, ms, n, memberships.filter((x) => x.member_id === ms.member_id && x.start_date > today));
    };
    // A few members at a time, so a big gym is done before the server's time limit.
    for (let i = 0; i < todo.length; i += 10) {
      const results = await Promise.allSettled(todo.slice(i, i + 10).map(giveDays));
      const failed = results.find((r) => r.status === "rejected");
      if (failed) {
        console.error(failed.reason);
        bad("Not everyone got their days yet. Press the button again with the same days and reason to finish. Nobody gets them twice.");
      }
    }
    return { count: new Set([...noted.keys(), ...todo.map((ms) => ms.member_id)]).size };
  });
}
/** The days were noted, but the plan's end was not moved yet. */
const isHalfDone = (x: PlanChange, ms: Membership) => x.membership_id === ms.id && ms.end_date === x.old_end;

// ---------------- expenses ----------------

export interface ExpenseInput {
  category: string;
  amount: number | string;
  mode: PayMode;
  spent_on: string;
  note: string;
}

export async function saveExpenseAction(id: string | null, input: ExpenseInput): Promise<Result> {
  return guard(async (c) => {
    const amount = rupees(input.amount, "Amount");
    if (amount <= 0) bad("Enter the amount spent.");
    const spent_on = date(input.spent_on, "Date");
    if (spent_on > todayIST()) bad("The date cannot be after today.");
    const row = {
      category: EXPENSE_CATEGORIES.includes(input.category) ? input.category : "Other",
      amount,
      mode: PAY_MODES.some((m) => m.value === input.mode) ? input.mode : "cash",
      spent_on,
      note: text(input.note, 200),
    };
    if (id) await c.db.update<Expense>("gym_expenses", id, row);
    else await c.db.insert<Expense>("gym_expenses", row);
    return {};
  });
}

export async function deleteExpenseAction(id: string): Promise<Result> {
  return guard(async (c) => {
    ownerOnly(c);
    await c.db.remove("gym_expenses", id);
    return {};
  });
}

// ---------------- enquiries ----------------

export interface EnquiryInput {
  name: string;
  phone: string;
  note: string;
  follow_up_on: string;
}

export async function saveEnquiryAction(id: string | null, input: EnquiryInput): Promise<Result> {
  return guard(async (c) => {
    const name = text(input.name, 80);
    if (!name) bad("Enter the person's name.");
    const phone = normalizePhone(input.phone);
    if (!isValidPhone(phone)) bad("Enter a 10-digit mobile number.");
    const { members, enquiries } = await c.load();
    const member = members.find((m) => m.phone === phone);
    if (member) bad(`${phone} already belongs to ${member.name}, who is a member.`);
    const same = enquiries.find((e) => e.phone === phone && e.status === "open" && e.id !== id);
    if (same) bad(`There is already an open enquiry from ${same.name} with this number.`);
    const row = { name, phone, note: text(input.note, 500), follow_up_on: input.follow_up_on ? date(input.follow_up_on, "Call again on") : null };
    if (id) await c.db.update<Enquiry>("gym_enquiries", id, row);
    else await c.db.insert<Enquiry>("gym_enquiries", { ...row, status: "open" });
    return {};
  });
}

/** Closes an enquiry when they are not interested, or opens it again to call today. */
export async function updateEnquiryAction(id: string, change: { status: "open" | "lost" }): Promise<Result> {
  return guard(async (c) => {
    await c.db.update<Enquiry>("gym_enquiries", id, change.status === "lost" ? { status: "lost", follow_up_on: null } : { status: "open", follow_up_on: todayIST() });
    return {};
  });
}

export async function deleteEnquiryAction(id: string): Promise<Result> {
  return guard(async (c) => {
    ownerOnly(c);
    await c.db.remove("gym_enquiries", id);
    return {};
  });
}
