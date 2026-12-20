import { fmtPhone } from "./phone";

const CHARS = "abcdefghjkmnpqrstuvwxyz23456789";

/** 8 easy-to-type characters (no 0/o or 1/l mix-ups), from the browser's secure random numbers. */
export function makePassword(length = 8): string {
  const n = new Uint32Array(length);
  crypto.getRandomValues(n);
  return Array.from(n, (x) => CHARS[x % CHARS.length]).join("");
}

/** WhatsApp message with a gym login, for the super admin to send to the person. */
export function loginMessage({ name, gym, phone, password, url }: { name: string; gym: string; phone: string; password: string; url: string }) {
  const first = name.trim().split(/\s+/)[0] || name;
  return [
    `Namaste ${first} ji 🙏`,
    `${gym} ke liye Gym Manager ka login:`,
    `Link: ${url}`,
    `Mobile: ${fmtPhone(phone)}`,
    `Password: ${password}`,
    `Login ke baad Settings mein apna password badal lein.`,
  ].join("\n");
}
