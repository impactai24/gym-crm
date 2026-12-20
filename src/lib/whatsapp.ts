/**
 * Puts values into a message: "Hi {name}" -> "Hi Ravi". Unknown {fields} are left as they are.
 * A line whose field is empty (say "Sampark: {gym_phone}" with no phone saved) is left out.
 */
const has = (vars: Record<string, string>, key: string) => Object.prototype.hasOwnProperty.call(vars, key);

export function fillTemplate(template: string, vars: Record<string, string>): string {
  return template
    .split("\n")
    .filter((line) => ![...line.matchAll(/\{(\w+)\}/g)].some(([, key]) => has(vars, key!) && !vars[key!]))
    .join("\n")
    .replace(/\{(\w+)\}/g, (whole, key: string) => (has(vars, key) ? vars[key]! : whole));
}

/** Opens WhatsApp (app on phone, web on computer) with the message typed in; the owner presses Send. */
export function waLink(phone: string, text: string): string {
  return `https://wa.me/91${phone}?text=${encodeURIComponent(text)}`;
}
