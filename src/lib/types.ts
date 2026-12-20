export type DurationUnit = "day" | "month";
export type PayMode = "cash" | "upi" | "card" | "bank";
export type ReminderKind = "expiring" | "expired" | "dues" | "receipt";
export type Gender = "male" | "female" | "other" | "";

export interface Plan {
  id: string;
  name: string;
  duration_value: number;
  duration_unit: DurationUnit;
  price: number;
  active: boolean;
  created_at: string;
}

export interface Member {
  id: string;
  name: string;
  phone: string;
  gender: Gender;
  dob: string | null;
  address: string;
  emergency_phone: string;
  notes: string;
  photo_path: string | null;
  joined_on: string;
  left_on: string | null;
  created_at: string;
}

export interface Membership {
  id: string;
  member_id: string;
  plan_id: string | null;
  plan_name: string;
  quantity: number;
  start_date: string;
  end_date: string;
  /** Plan price x quantity: what it would normally cost. */
  list_price: number;
  /** What the owner agreed to charge (list_price - final_price = discount). */
  final_price: number;
  admission_fee: number;
  kind: "new" | "renewal";
  notes: string;
  created_at: string;
}

export interface Payment {
  id: string;
  member_id: string;
  membership_id: string | null;
  amount: number;
  mode: PayMode;
  paid_on: string;
  receipt_no: number;
  note: string;
  created_at: string;
}

export interface Reminder {
  id: string;
  member_id: string;
  membership_id: string | null;
  kind: ReminderKind;
  sent_at: string;
  created_at: string;
}

export type GymStatus = "active" | "suspended";

/** One gym on the platform. Added by the super admin; also holds that gym's own settings. */
export interface Gym {
  id: string;
  name: string;
  city: string;
  address: string;
  /** Number members can call, shown on receipts. The gym owner can change it. */
  phone: string;
  /** The gym's WhatsApp number. Only the super admin can change it. */
  whatsapp_phone: string;
  /** Suspended gyms cannot sign in until the super admin turns them back on. */
  status: GymStatus;
  /** Until when the gym has paid for the software (the super admin's record). */
  paid_till: string | null;
  admin_notes: string;
  /** WhatsApp reminder goes this many days before the plan ends. */
  reminder_days: number;
  expiring_tpl: string;
  expired_tpl: string;
  dues_tpl: string;
  receipt_tpl: string;
  /** Highest receipt number ever given (numbers are never reused, even after a delete). */
  last_receipt_no: number;
  created_at: string;
}

/** Someone who can sign in to a gym with their mobile number and password. */
export interface GymUser {
  id: string;
  gym_id: string;
  name: string;
  phone: string;
  password_hash: string;
  active: boolean;
  session_version: number;
  failed_logins: number;
  locked_until: string | null;
  last_login_at: string | null;
  created_at: string;
}

export const PAY_MODES: { value: PayMode; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "bank", label: "Bank transfer" },
];
export const payModeLabel = (m: PayMode) => PAY_MODES.find((x) => x.value === m)?.label ?? m;

export const DEFAULT_TEMPLATES = {
  expiring_tpl:
    "Namaste {name} ji 🙏\nAapki {gym} membership ({plan}) {end_date} ko khatam ho rahi hai ({days_left}).\nTraining band na ho, isliye time par renew karwa lein.\nDhanyavaad!",
  expired_tpl:
    "Namaste {name} ji 🙏\nAapki {gym} membership ({plan}) {end_date} ko khatam ho gayi hai.\nRenew karwa ke phir se training shuru karein. Hum aapka intezaar kar rahe hain! 💪",
  dues_tpl: "Namaste {name} ji 🙏\n{gym} mein aapki {dues} fees baaki hai.\nAgli visit par jama kar dein. Dhanyavaad!",
  receipt_tpl:
    "Namaste {name} ji 🙏\n{gym} – fees mil gayi ✅\nReceipt no. {receipt_no}\nAmount: {amount} ({mode}) on {paid_on}\nPlan: {plan}, valid till {end_date}\nBaaki: {dues}\nSampark: {gym_phone}\nDhanyavaad!",
};

/** Settings a new gym starts with. */
export const GYM_DEFAULTS = {
  city: "",
  address: "",
  phone: "",
  whatsapp_phone: "",
  status: "active" as GymStatus,
  paid_till: null as string | null,
  admin_notes: "",
  reminder_days: 2,
  expiring_tpl: "",
  expired_tpl: "",
  dues_tpl: "",
  receipt_tpl: "",
  last_receipt_no: 0,
};

export const TEMPLATE_FIELDS = ["{name}", "{gym}", "{gym_phone}", "{plan}", "{end_date}", "{days_left}", "{dues}", "{amount}", "{mode}", "{paid_on}", "{receipt_no}"];
