// Fills .data/gym.json with three demo gyms so every screen has something to show.
// Local trial only: it refuses to run when Supabase keys are set, so real data is never touched.
//   npm run seed           -> replaces .data/gym.json with demo data
//
// Demo logins (test values for this local file only; the super admin is SUPER_ADMIN_EMAIL in .env.local):
//   Iron Paradise Gym  owner   9000000101 / iron-owner-1
//                      manager 9000000111 / iron-manager-1
//   FitZone Studio     owner   9000000102 / fitzone-owner-1
//   Muscle Hub         owner   9000000103 / muscle-owner-1   (gym is paused: sign-in is refused)
import { mkdir, writeFile, readFile } from "fs/promises";
import { randomBytes, randomUUID, scryptSync } from "crypto";
import path from "path";

for (const f of [".env.local", ".env"]) {
  try {
    for (const line of (await readFile(f, "utf8")).split("\n")) {
      const m = line.match(/^\s*(SUPABASE_URL|SUPABASE_SERVICE_ROLE_KEY)\s*=\s*(\S+)/);
      if (m) process.env[m[1]] ??= m[2];
    }
  } catch {}
}
if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Supabase keys are set: the demo data is only for the local file. Nothing was changed.");
  process.exit(1);
}

const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
const day = (n) => {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const ts = (n, hour = 10) => new Date(`${day(n)}T${String(hour).padStart(2, "0")}:00:00+05:30`).toISOString();
const hash = (pw) => {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64")}$${scryptSync(pw, salt, 32).toString("base64")}`;
};

const db = { gyms: [], gym_users: [], gym_plans: [], gym_members: [], gym_memberships: [], gym_payments: [], gym_reminders: [], gym_attendance: [], gym_plan_changes: [], gym_expenses: [], gym_enquiries: [], gym_deleted_payments: [] };

function gym(name, extra) {
  const g = {
    id: randomUUID(), name, city: "", address: "", phone: "", whatsapp_phone: "", status: "active", paid_till: null, admin_notes: "",
    reminder_days: 2, expiring_tpl: "", expired_tpl: "", dues_tpl: "", receipt_tpl: "", absent_tpl: "", birthday_tpl: "", attendance_on: false, last_receipt_no: 0, created_at: ts(-200), ...extra,
  };
  db.gyms.push(g);
  return g;
}
function login(g, name, phone, password, extra = {}) {
  db.gym_users.push({ id: randomUUID(), gym_id: g.id, name, phone, role: "owner", password_hash: hash(password), active: true, session_version: 1, last_login_at: null, created_at: ts(-200), ...extra });
}

let G; // the gym the helpers below add to
const plan = (name, duration_value, duration_unit, price, active = true) => {
  const p = { id: randomUUID(), gym_id: G.id, name, duration_value, duration_unit, price, active, created_at: ts(-200) };
  db.gym_plans.push(p);
  return p;
};
function member(name, phone, extra = {}) {
  const m = { id: randomUUID(), gym_id: G.id, name, phone, gender: "", dob: null, address: "", emergency_phone: "", notes: "", photo_path: null, joined_on: day(-60), left_on: null, created_at: ts(-60), ...extra };
  db.gym_members.push(m);
  return m;
}
/** A plan from `start` (days from today) to `end`, with the price agreed and what was paid. */
function ms(m, p, start, end, { qty = 1, final, fee = 0, kind = "new", paid = [], notes = "" } = {}) {
  const row = {
    id: randomUUID(),
    gym_id: G.id,
    member_id: m.id,
    plan_id: p.id,
    plan_name: qty > 1 ? `${p.name} × ${qty}` : p.name,
    quantity: qty,
    start_date: day(start),
    end_date: day(end),
    list_price: p.price * qty,
    final_price: final ?? p.price * qty,
    admission_fee: fee,
    kind,
    notes,
    // Entered on its start day, or today for a renewal that starts later.
    created_at: ts(Math.min(start, 0), 9),
  };
  db.gym_memberships.push(row);
  for (const [amount, mode, on] of paid) {
    G.last_receipt_no = (G.last_receipt_no || 100) + 1;
    db.gym_payments.push({ id: randomUUID(), gym_id: G.id, member_id: m.id, membership_id: row.id, amount, mode, paid_on: day(on), receipt_no: G.last_receipt_no, note: "", created_at: ts(on, 7) });
  }
  return row;
}
const remind = (m, row, kind, on) => db.gym_reminders.push({ id: randomUUID(), gym_id: G.id, member_id: m.id, membership_id: row?.id ?? null, kind, sent_at: ts(on, 8), created_at: ts(on, 8) });

// ================= Gym 1: every scenario =================
G = gym("Iron Paradise Gym", { city: "Karnal", address: "Main Market, Sector 12", whatsapp_phone: "9812345678", paid_till: day(40), admin_notes: "₹500/month. Pays by UPI.", attendance_on: true });
login(G, "Ravi Arora", "9000000101", "iron-owner-1", { last_login_at: ts(-1, 9) });
login(G, "Sonu (manager)", "9000000111", "iron-manager-1", { role: "manager" });
const P = {
  m1: plan("1 Month", 1, "month", 600),
  m3: plan("3 Months", 3, "month", 1600),
  m6: plan("6 Months", 6, "month", 3000),
  m12: plan("12 Months", 12, "month", 5500),
  d15: plan("15 Days", 15, "day", 400),
  student: plan("Student Offer", 1, "month", 450, false),
};

// Ends in 2 days -> on today's reminder list.
const rahul = member("Rahul Sharma", "9876543210", { gender: "male", dob: "1998-04-12", address: "Model Town", emergency_phone: "9876500001", notes: "Weight loss. Morning batch." });
ms(rahul, P.m1, -28, 2, { paid: [[600, "upi", -28]] });
// 3 months at a discount (1600 -> 1500), ends today.
const priya = member("Priya Verma", "9812300002", { gender: "female" });
ms(priya, P.m3, -91, 0, { final: 1500, paid: [[1500, "cash", -91]], notes: "Festive offer" });
// Ended 3 days ago, not renewed.
const amit = member("Amit Kumar", "9812300003", { gender: "male" });
ms(amit, P.m1, -33, -3, { paid: [[600, "cash", -33]] });
// Ended 40 days ago: past the 30-day follow-up.
const sunita = member("Sunita Devi", "9812300004", { gender: "female", joined_on: day(-120) });
ms(sunita, P.m1, -70, -40, { paid: [[600, "cash", -70]] });
// Took 1 Month x 2: 1200 -> 1100, paid 600 now, 500 due. The example from the brief.
const vikram = member("Vikram Singh", "9812300005", { gender: "male" });
ms(vikram, P.m1, -20, 40, { qty: 2, final: 1100, paid: [[600, "cash", -20]] });
// Yearly with admission fee, paid in two parts (this month and last).
const neha = member("Neha Gupta", "9812300006", { gender: "female", dob: `1997${today.slice(4)}`, joined_on: day(-45) });
ms(neha, P.m12, -45, 319, { fee: 500, paid: [[3000, "card", -45], [3000, "upi", 0]] });
// Ends in 5 days: "expiring soon" but not yet time for the reminder.
const karan = member("Karan Mehta", "9812300007", { gender: "male" });
ms(karan, P.m1, -25, 5, { paid: [[600, "upi", -25]] });
// Left the gym.
const pooja = member("Pooja Rani", "9812300008", { gender: "female", left_on: day(-10) });
ms(pooja, P.m1, -35, -5, { paid: [[600, "cash", -35]] });
// Renewed early: current plan ends tomorrow, the renewal starts the day after.
const deepak = member("Deepak Yadav", "9812300009", { gender: "male" });
ms(deepak, P.m3, -88, 1, { paid: [[1600, "upi", -88]] });
ms(deepak, P.m3, 2, 92, { kind: "renewal", final: 1550, paid: [[1550, "upi", 0]] });
// Admission without a plan yet.
member("Anjali Kapoor", "9812300010", { gender: "female", joined_on: day(-1), created_at: ts(-1) });
// Ended yesterday, "plan ended" message already sent -> not on the list again.
const rohit = member("Rohit Malik", "9812300011", { gender: "male" });
const rohitMs = ms(rohit, P.d15, -15, -1, { paid: [[400, "cash", -15]] });
remind(rohit, rohitMs, "expiring", -3);
remind(rohit, rohitMs, "expired", 0);
// Ends tomorrow, reminder already sent -> shows "Reminded", not on today's list.
const manish = member("Manish Chauhan", "9812300012", { gender: "male" });
const manishMs = ms(manish, P.m1, -29, 1, { paid: [[600, "cash", -29]] });
remind(manish, manishMs, "expiring", -1);
// Last month's payment for the report.
const sahil = member("Sahil Arora", "9812300013", { gender: "male", joined_on: day(-40) });
ms(sahil, P.m6, -40, 141, { final: 2800, paid: [[2800, "bank", -40]] });


// Attendance for the last 45 days: Vikram stopped coming 9 days ago and Karan 4 days ago; the others come most days.
const came = (m, days) => days.forEach((d) => db.gym_attendance.push({ id: randomUUID(), gym_id: G.id, member_id: m.id, day: day(d), created_at: ts(d, [6, 7, 7, 8, 18, 19][Math.abs(d * 7 + m.name.length) % 6]) }));
const span = (from, to, skip) => Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((d) => d % skip !== 0);
came(rahul, span(-28, -1, 6));
came(priya, span(-45, -1, 4));
came(vikram, span(-20, -9, 5));
came(neha, span(-45, -1, 3));
came(karan, span(-25, -4, 7));
came(deepak, span(-45, -1, 5));
came(manish, span(-29, -1, 6));
came(sahil, span(-40, -2, 4));

const expense = (category, amount, mode, on, note = "") => db.gym_expenses.push({ id: randomUUID(), gym_id: G.id, category, amount, mode, spent_on: day(on), note, created_at: ts(on, 11) });
for (const back of [0, 30, 60]) {
  expense("Rent", 1500, "bank", -back - 2);
  expense("Electricity", 450 + back, "upi", -back - 5);
}
expense("Repair", 700, "cash", -12, "Treadmill belt");

const enquiry = (name, phone, note, follow, on, status = "open") => db.gym_enquiries.push({ id: randomUUID(), gym_id: G.id, name, phone, note, follow_up_on: follow === null ? null : day(follow), status, created_at: ts(on, 12) });
enquiry("Harsh Vohra", "9812400001", "Asked for 3 months, evening batch.", 0, -2);
enquiry("Simran Kaur", "9812400002", "Will visit with her sister.", -1, -4);
enquiry("Gaurav Jain", "9812400003", "", 4, -1);
enquiry("Tarun Bedi", "9812400004", "Too far from home.", null, -20, "lost");

// ================= Gym 2: small, subscription ends in 3 days; shares a member's number with gym 1 =================
G = gym("FitZone Studio", { city: "Jaipur", whatsapp_phone: "9829000002", paid_till: day(3) });
login(G, "Meena Joshi", "9000000102", "fitzone-owner-1");
const F1 = plan("Monthly", 1, "month", 800);
const F3 = plan("Quarterly", 3, "month", 2200);
// Same mobile as Rahul at Iron Paradise: allowed, because numbers are unique per gym.
const rahulF = member("Rahul Sharma", "9876543210", { gender: "male" });
ms(rahulF, F1, -10, 20, { paid: [[800, "upi", -10]] });
const kavya = member("Kavya Singh", "9829100001", { gender: "female" });
ms(kavya, F3, -88, 1, { final: 2000, paid: [[2000, "cash", -88]] });
const arjun = member("Arjun Rathore", "9829100002", { gender: "male" });
ms(arjun, F1, -5, 25, { paid: [[500, "cash", -5]] });

// ================= Gym 3: paused (stopped paying) =================
G = gym("Muscle Hub", { city: "Hisar", whatsapp_phone: "9896000003", status: "suspended", paid_till: day(-10), admin_notes: "Not paid since last month." });
login(G, "Vijay Kumar", "9000000103", "muscle-owner-1");
const M1 = plan("1 Month", 1, "month", 500);
const pankaj = member("Pankaj Saini", "9896100001", { gender: "male" });
ms(pankaj, M1, -20, 10, { paid: [[500, "cash", -20]] });

const file = path.join(process.cwd(), ".data", "gym.json");
await mkdir(path.dirname(file), { recursive: true });
await writeFile(file, JSON.stringify(db, null, 2));
console.log(`Demo data written to ${file}: ${db.gyms.length} gyms, ${db.gym_users.length} logins, ${db.gym_members.length} members, ${db.gym_payments.length} payments (today is ${today}).`);
