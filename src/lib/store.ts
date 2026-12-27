import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Gym, GymUser } from "./types";

/*
 * The only place that touches the database.
 *
 * With SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY set, rows live in Supabase (see supabase/schema.sql).
 * Without them (trying it out on a computer) everything is kept in .data/gym.json. Vercel cannot
 * write files, so there the Supabase keys are required.
 *
 * Member data is only reachable through gymStore(gymId): every read, update and delete it makes is
 * filtered by that gym, and every insert is stamped with it. A wrong id from another gym simply
 * matches nothing. Only the super admin code uses the gyms / gym_users functions further down.
 */

export type GymTable = "gym_plans" | "gym_members" | "gym_memberships" | "gym_payments" | "gym_reminders" | "gym_attendance" | "gym_plan_changes" | "gym_expenses" | "gym_enquiries" | "gym_deleted_payments";
const GYM_TABLES: GymTable[] = ["gym_deleted_payments", "gym_attendance", "gym_plan_changes", "gym_expenses", "gym_enquiries", "gym_reminders", "gym_payments", "gym_memberships", "gym_members", "gym_plans"];
type Table = GymTable | "gyms" | "gym_users" | "gym_login_tries" | "gym_ended_sessions";
type Row = { id: string; created_at: string } & Record<string, unknown>;
type Where = Record<string, string>;

let client: SupabaseClient | null | undefined;
function supabase(): SupabaseClient | null {
  if (client === undefined) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    client = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
  }
  return client;
}

export const storageLabel = () => (supabase() ? "Supabase (online)" : "This computer (.data/gym.json)");

function fail(message: string): never {
  throw new Error(message);
}
/** Two phones collected the same fee: the second one is refused. The same check is in schema.sql (gym_payment_within_due). */
const OVER_DUE = "This is more than what is still due. Someone may have just saved a payment for this plan. Refresh the page and check.";
/** The database's own wording stays in the server log; the person sees a plain message. */
function dbError(table: string, e: { code?: string; message: string }): never {
  // A table or column this version needs is missing.
  if (["42P01", "42703", "PGRST204", "PGRST205"].includes(e.code ?? "")) {
    console.error(`[db] ${table}:`, e.code, e.message);
    fail("The database needs an update: run supabase/schema.sql again in Supabase.");
  }
  if (e.code === "23505") fail("This already exists.");
  if (e.message.includes("payment_over_due")) fail(OVER_DUE);
  console.error(`[db] ${table}:`, e.code ?? "", e.message);
  fail("Could not reach the database. Check the internet and try again.");
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** An id that is not an id (a mistyped link, a tampered request) can match nothing: skip the database. */
const idsOk = (where: Where) => Object.entries(where).every(([k, v]) => (k === "id" || k.endsWith("_id") ? UUID_RE.test(v) : true));

// ---------------- local file ----------------
const FILE = path.join(process.cwd(), ".data", "gym.json");
type Local = Partial<Record<Table, Row[]>>;

/** A file from before there were roles: each gym's first login is its owner, as schema.sql does. */
function withRoles(db: Local): Local {
  const seen = new Set<unknown>();
  for (const u of db.gym_users ?? []) {
    u.role ??= seen.has(u.gym_id) ? "manager" : "owner";
    seen.add(u.gym_id);
  }
  return db;
}

async function readLocal(): Promise<Local> {
  let text: string;
  try {
    text = await fs.readFile(FILE, "utf8");
  } catch (e) {
    // No file yet is a fresh start. Anything else must stop here: carrying on as if it were empty would save over it.
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw e;
  }
  try {
    return withRoles(JSON.parse(text) as Local);
  } catch {
    fail("The data file .data/gym.json is damaged, so nothing was changed. Put back a good copy, or delete it to start again.");
  }
}

async function writeLocal(data: Local) {
  if (process.env.VERCEL) fail("Database is not set up: add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel, then redeploy.");
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  const pending = `${FILE}.${randomUUID()}.tmp`;
  try {
    await fs.writeFile(pending, JSON.stringify(data, null, 2));
    await fs.rename(pending, FILE);
  } finally {
    await fs.rm(pending, { force: true });
  }
}

// One JSON file, so every change runs one at a time.
let queue: Promise<unknown> = Promise.resolve();
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

const matches = (r: Row, where: Where) => Object.entries(where).every(([k, v]) => r[k] === v);
/** A local "unique index": the same checks Supabase makes, so the trial behaves like the real thing. */
const UNIQUE: Partial<Record<Table, string[][]>> = {
  gym_users: [["phone"]],
  gym_members: [["gym_id", "phone"]],
  gym_payments: [["gym_id", "receipt_no"]],
  gym_deleted_payments: [["gym_id", "receipt_no"]],
  gym_attendance: [["gym_id", "member_id", "day"]],
  gym_ended_sessions: [["session"]],
};
function checkUnique(rows: Row[], table: Table, row: Row) {
  for (const cols of UNIQUE[table] ?? []) {
    if (rows.some((r) => r.id !== row.id && cols.every((c) => r[c] === row[c]))) fail("This already exists.");
  }
}

/** Payments on a plan never add up to more than its price: the local twin of the trigger in schema.sql. */
function checkDue(db: Local, table: Table, row: Row) {
  if (table !== "gym_payments" || !row.membership_id) return;
  const ms = (db.gym_memberships ?? []).find((m) => m.id === row.membership_id);
  if (!ms) return;
  const paid = (db.gym_payments ?? []).filter((p) => p.membership_id === ms.id).reduce((n, p) => n + Number(p.amount), 0);
  if (paid + Number(row.amount) > Number(ms.final_price) + Number(ms.admission_fee)) fail(OVER_DUE);
}

// ---------------- generic, always with a filter ----------------

/** A date column between two days, both included. */
export interface Between {
  column: string;
  from: string;
  to: string;
}

/** Rows matching `where`, oldest first. Read in pages of 1000 so a big gym is never cut off. */
async function select<T>(table: Table, where: Where, between?: Between): Promise<T[]> {
  if (!idsOk(where)) return [];
  const s = supabase();
  if (s) {
    const out: Row[] = [];
    for (let from = 0; ; from += 1000) {
      let q = s.from(table).select("*");
      for (const [k, v] of Object.entries(where)) q = q.eq(k, v);
      if (between) q = q.gte(between.column, between.from).lte(between.column, between.to);
      const { data, error } = await q.order("created_at", { ascending: true }).order("id").range(from, from + 999);
      if (error) dbError(table, error);
      out.push(...((data ?? []) as Row[]));
      if (!data || data.length < 1000) break;
    }
    return out as T[];
  }
  return ((await readLocal())[table] ?? []).filter(
    (r) => matches(r, where) && (!between || ((r[between.column] as string) >= between.from && (r[between.column] as string) <= between.to)),
  ) as T[];
}

async function insertRow<T>(table: Table, row: Record<string, unknown>): Promise<T> {
  const full = { id: randomUUID(), created_at: new Date().toISOString(), ...row } as Row;
  const s = supabase();
  if (s) {
    const { data, error } = await s.from(table).insert(full).select().single();
    if (error) dbError(table, error);
    return data as T;
  }
  return locked(async () => {
    const db = await readLocal();
    const rows = (db[table] ??= []);
    checkUnique(rows, table, full);
    checkDue(db, table, full);
    rows.push(full);
    await writeLocal(db);
    return full as T;
  });
}

/** Changes the one row matching `where`; null if there is none. id, gym_id and created_at never change. */
async function updateRow<T>(table: Table, where: Where, patch: Record<string, unknown>): Promise<T | null> {
  const { id: _id, gym_id: _g, created_at: _c, ...rest } = patch;
  if (!idsOk(where)) return null;
  const s = supabase();
  if (s) {
    let q = s.from(table).update(rest);
    for (const [k, v] of Object.entries(where)) q = q.eq(k, v);
    const { data, error } = await q.select().maybeSingle();
    if (error) dbError(table, error);
    return (data as T) ?? null;
  }
  return locked(async () => {
    const db = await readLocal();
    const rows = db[table] ?? [];
    const i = rows.findIndex((r) => matches(r, where));
    if (i < 0) return null;
    const next = { ...rows[i], ...rest } as Row;
    checkUnique(rows, table, next);
    rows[i] = next;
    await writeLocal(db);
    return next as T;
  });
}

async function deleteRows(table: Table, where: Where): Promise<void> {
  if (Object.keys(where).length === 0) fail("Refusing to delete without a filter.");
  if (!idsOk(where)) return;
  const s = supabase();
  if (s) {
    let q = s.from(table).delete();
    for (const [k, v] of Object.entries(where)) q = q.eq(k, v);
    const { error } = await q;
    if (error) dbError(table, error);
    return;
  }
  return locked(async () => {
    const db = await readLocal();
    db[table] = (db[table] ?? []).filter((r) => !matches(r, where));
    await writeLocal(db);
  });
}

/**
 * Adds 1 to a counter and returns the new value. Two requests at the same moment never get the same
 * number: the change only goes through if the counter is still what was read, otherwise it is read again.
 */
async function bump(table: "gyms", id: string, column: string): Promise<number> {
  if (!UUID_RE.test(id)) fail("Not found.");
  const s = supabase();
  if (s) {
    for (let attempt = 0; attempt < 25; attempt++) {
      const { data: row, error } = await s.from(table).select("*").eq("id", id).maybeSingle();
      if (error) dbError(table, error);
      if (!row) fail("Not found.");
      const now = Number((row as Row)[column]) || 0;
      const { data, error: e2 } = await s.from(table).update({ [column]: now + 1 }).eq("id", id).eq(column, now).select("id");
      if (e2) dbError(table, e2);
      if (data?.length) return now + 1;
    }
    fail("The server is busy. Try again.");
  }
  return locked(async () => {
    const db = await readLocal();
    const row = (db[table] ?? []).find((r) => r.id === id);
    if (!row) fail("Not found.");
    const next = (Number(row[column]) || 0) + 1;
    row[column] = next;
    await writeLocal(db);
    return next;
  });
}

// ---------------- one gym's data ----------------

export function gymStore(gymId: string) {
  if (!gymId) fail("No gym chosen.");
  const scope = { gym_id: gymId };
  return {
    all: <T>(table: GymTable) => select<T>(table, scope),
    one: async <T>(table: GymTable, id: string): Promise<T | null> => (await select<T>(table, { id, ...scope }))[0] ?? null,
    /** Only the rows whose date column falls in a period (attendance grows by the day, so it is never read whole). */
    between: <T>(table: GymTable, column: string, from: string, to: string) => select<T>(table, scope, { column, from, to }),
    insert: <T>(table: GymTable, row: Record<string, unknown>) => insertRow<T>(table, { ...row, gym_id: gymId }),
    async update<T>(table: GymTable, id: string, patch: Record<string, unknown>): Promise<T> {
      const row = await updateRow<T>(table, { id, ...scope }, patch);
      return row ?? fail("Not found. It may have been deleted.");
    },
    /** Delete rows of this gym where `column` equals `value` (id, member_id, membership_id...). */
    removeWhere: (table: GymTable, column: string, value: string) => deleteRows(table, { [column]: value, ...scope }),
    remove: (table: GymTable, id: string) => deleteRows(table, { id, ...scope }),
  };
}
export type GymStore = ReturnType<typeof gymStore>;

// ---------------- gyms and logins (super admin + sign-in) ----------------

export async function listGyms(): Promise<Gym[]> {
  const s = supabase();
  if (s) {
    const { data, error } = await s.from("gyms").select("*").order("created_at", { ascending: true });
    if (error) dbError("gyms", error);
    return (data ?? []) as Gym[];
  }
  return ((await readLocal()).gyms ?? []) as unknown as Gym[];
}
export async function getGymRow(id: string): Promise<Gym | null> {
  return (await select<Gym>("gyms", { id }))[0] ?? null;
}
export const insertGym = (row: Record<string, unknown>) => insertRow<Gym>("gyms", row);
export async function updateGym(id: string, patch: Record<string, unknown>): Promise<Gym> {
  return (await updateRow<Gym>("gyms", { id }, patch)) ?? fail("Gym not found.");
}
/** Removes a gym with all its members, payments, logins and photos. */
export async function deleteGym(id: string): Promise<void> {
  // Supabase does this with "on delete cascade"; the local file needs it done by hand.
  if (!supabase()) {
    for (const t of GYM_TABLES) await deleteRows(t, { gym_id: id });
    await deleteRows("gym_users", { gym_id: id });
  }
  await deleteRows("gyms", { id });
  await deleteGymPhotos(id).catch(() => undefined);
}

export const listUsers = (gymId: string) => select<GymUser>("gym_users", { gym_id: gymId });
export async function allUsers(): Promise<GymUser[]> {
  const s = supabase();
  if (s) {
    const out: GymUser[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await s.from("gym_users").select("*").order("created_at").range(from, from + 999);
      if (error) dbError("gym_users", error);
      out.push(...((data ?? []) as GymUser[]));
      if (!data || data.length < 1000) break;
    }
    return out;
  }
  return ((await readLocal()).gym_users ?? []) as unknown as GymUser[];
}
export const findUserByPhone = async (phone: string) => (await select<GymUser>("gym_users", { phone }))[0] ?? null;
export const getUser = async (id: string) => (await select<GymUser>("gym_users", { id }))[0] ?? null;
export const insertUser = (row: Record<string, unknown>) => insertRow<GymUser>("gym_users", row);
export async function updateUser(id: string, patch: Record<string, unknown>): Promise<GymUser> {
  return (await updateRow<GymUser>("gym_users", { id }, patch)) ?? fail("Login not found.");
}
export async function deleteUser(id: string): Promise<void> {
  await deleteRows("gym_users", { id });
  await clearLoginTries(id);
}

export interface LoginTry {
  id: string;
  login: string;
  source: string;
  known: boolean;
  created_at: string;
}
/** Sign-in tries for a login (a gym_users id, or "super") since a moment. */
export const loginTries = (login: string, since: string) =>
  select<LoginTry>("gym_login_tries", { login }, { column: "created_at", from: since, to: new Date(Date.now() + 86_400_000).toISOString() });
export const addLoginTry = (login: string, source: string, known: boolean) => insertRow<LoginTry>("gym_login_tries", { login, source, known });
/** Forgets a login's tries: from one device or address, or all of them. */
export const clearLoginTries = (login: string, source?: string) => deleteRows("gym_login_tries", source ? { login, source } : { login });
/** Removes rows whose time column is before a moment (ISO text). */
async function dropBefore(table: "gym_login_tries" | "gym_ended_sessions", column: string, before: string): Promise<void> {
  const s = supabase();
  if (s) {
    const { error } = await s.from(table).delete().lt(column, before);
    if (error) dbError(table, error);
    return;
  }
  return locked(async () => {
    const db = await readLocal();
    db[table] = (db[table] ?? []).filter((r) => (r[column] as string) >= before);
    await writeLocal(db);
  });
}
/** Tries older than this no longer count for anyone, so they are not kept. */
export const dropOldLoginTries = (before: string) => dropBefore("gym_login_tries", "created_at", before);

export const isSessionEnded = async (session: string) => (await select("gym_ended_sessions", { session })).length > 0;
/** Remembers a signed-out session until its cookie would have run out by itself. */
export async function endSession(session: string, expires: number): Promise<void> {
  await dropBefore("gym_ended_sessions", "expires_at", new Date().toISOString());
  if (!(await isSessionEnded(session))) await insertRow("gym_ended_sessions", { session, expires_at: new Date(expires).toISOString() });
}

/** The gym's next receipt number. */
export const nextReceiptNo = (gymId: string) => bump("gyms", gymId, "last_receipt_no");

export interface GymStats {
  members: number;
  active_members: number;
  month_collection: number;
  last_payment_at: string | null;
}

/** Members, active members and this month's collection for every gym (super admin's list). */
export async function gymStats(today: string): Promise<Map<string, GymStats>> {
  const out = new Map<string, GymStats>();
  const s = supabase();
  if (s) {
    const { data, error } = await s.from("gym_stats").select("*");
    if (error) dbError("gym_stats", error);
    for (const r of data ?? []) {
      out.set(r.gym_id as string, {
        members: Number(r.members),
        active_members: Number(r.active_members),
        month_collection: Number(r.month_collection),
        last_payment_at: (r.last_payment_at as string) ?? null,
      });
    }
    return out;
  }
  // Same sums as the gym_stats view in schema.sql.
  const db = await readLocal();
  const month = `${today.slice(0, 7)}-01`;
  const present = new Map((db.gym_members ?? []).filter((m) => !m.left_on).map((m) => [m.id, m.gym_id as string]));
  const get = (g: string) => out.get(g) ?? (out.set(g, { members: 0, active_members: 0, month_collection: 0, last_payment_at: null }), out.get(g)!);
  for (const g of present.values()) get(g).members++;
  const active = new Set<string>();
  for (const ms of db.gym_memberships ?? []) if (present.has(ms.member_id as string) && (ms.end_date as string) >= today) active.add(ms.member_id as string);
  for (const id of active) get(present.get(id)!).active_members++;
  for (const p of db.gym_payments ?? []) {
    const st = get(p.gym_id as string);
    if ((p.paid_on as string) >= month) st.month_collection += Number(p.amount);
    if (!st.last_payment_at || p.created_at > st.last_payment_at) st.last_payment_at = p.created_at;
  }
  return out;
}

// ---------------- photos (one folder per gym) ----------------
const BUCKET = "gym-member-photos";
const PHOTO_DIR = path.join(process.cwd(), ".data", "photos");
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const PHOTO_NAME = new RegExp(`^${UUID}/${UUID}-\\d+\\.(jpg|png|webp)$`);
/** gymId/memberId-time.jpg: the gym's folder keeps photos apart, and the check stops odd paths. */
export const photoName = (gymId: string, memberId: string, ext: string) => `${gymId}/${memberId}-${Date.now()}.${ext}`;
const safe = (name: string) => (PHOTO_NAME.test(name) ? name : fail("Bad photo name."));

export async function savePhoto(name: string, bytes: Buffer, contentType: string): Promise<void> {
  safe(name);
  const s = supabase();
  if (s) {
    const { error } = await s.storage.from(BUCKET).upload(name, bytes, { contentType, upsert: true });
    if (error) fail(`Photo upload failed: ${error.message}`);
    return;
  }
  if (process.env.VERCEL) fail("Photo storage is not set up: add the Supabase keys in Vercel.");
  const file = path.join(PHOTO_DIR, name);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, bytes);
}

export async function readPhoto(name: string): Promise<Buffer | null> {
  if (!PHOTO_NAME.test(name)) return null;
  const s = supabase();
  if (s) {
    const { data, error } = await s.storage.from(BUCKET).download(name);
    if (error || !data) return null;
    return Buffer.from(await data.arrayBuffer());
  }
  try {
    return await fs.readFile(path.join(PHOTO_DIR, name));
  } catch {
    return null;
  }
}

export async function deletePhoto(name: string): Promise<void> {
  if (!PHOTO_NAME.test(name)) return;
  const s = supabase();
  if (s) {
    await s.storage.from(BUCKET).remove([name]);
    return;
  }
  await fs.rm(path.join(PHOTO_DIR, name), { force: true });
}

async function deleteGymPhotos(gymId: string): Promise<void> {
  if (!new RegExp(`^${UUID}$`).test(gymId)) return;
  const s = supabase();
  if (s) {
    for (;;) {
      const { data } = await s.storage.from(BUCKET).list(gymId, { limit: 1000 });
      if (!data?.length) break;
      await s.storage.from(BUCKET).remove(data.map((f) => `${gymId}/${f.name}`));
      if (data.length < 1000) break;
    }
    return;
  }
  await fs.rm(path.join(PHOTO_DIR, gymId), { recursive: true, force: true });
}
