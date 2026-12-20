import { currentGym } from "@/lib/auth";
import { getGym } from "@/lib/data";
import { isIsoDate, todayIST } from "@/lib/dates";
import { STATUS_LABEL } from "@/lib/status";
import { payModeLabel } from "@/lib/types";

/* Spreadsheet downloads (CSV opens in Excel and Google Sheets). */

const cell = (v: unknown) => {
  const s = String(v ?? "");
  // A leading = + - @ would run as a formula in Excel.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
const csv = (rows: unknown[][]) => "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");

export async function GET(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  if (!(await currentGym())) return new Response("Sign in first", { status: 401 });
  const { kind } = await params;
  const today = todayIST();
  const data = await getGym(today);
  let body: string;
  if (kind === "members") {
    body = csv([
      ["Name", "Mobile", "Status", "Plan", "Start", "Valid till", "Normal price", "Final price", "Discount", "Total paid", "Due", "Joined", "Gender", "Date of birth", "Emergency contact", "Address", "Notes"],
      ...data.summaries.map((s) => [
        s.member.name,
        s.member.phone,
        STATUS_LABEL[s.status],
        s.latest?.plan_name ?? "",
        s.latest?.start_date ?? "",
        s.latest?.end_date ?? "",
        s.latest?.list_price ?? "",
        s.latest?.final_price ?? "",
        s.latest?.discount ?? "",
        s.paidTotal,
        s.due,
        s.member.joined_on,
        s.member.gender ? s.member.gender[0]!.toUpperCase() + s.member.gender.slice(1) : "",
        s.member.dob ?? "",
        s.member.emergency_phone,
        s.member.address,
        s.member.notes,
      ]),
    ]);
  } else if (kind === "payments") {
    const url = new URL(req.url);
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const names = new Map(data.members.map((m) => [m.id, m]));
    const plans = new Map(data.memberships.map((m) => [m.id, m.plan_name]));
    const list = data.payments
      .filter((p) => (!isIsoDate(from) || p.paid_on >= from) && (!isIsoDate(to) || p.paid_on <= to))
      .sort((a, b) => a.paid_on.localeCompare(b.paid_on) || a.receipt_no - b.receipt_no);
    body = csv([
      ["Receipt no", "Date", "Member", "Mobile", "Plan", "Mode", "Amount", "Note"],
      ...list.map((p) => [p.receipt_no, p.paid_on, names.get(p.member_id)?.name ?? "", names.get(p.member_id)?.phone ?? "", p.membership_id ? plans.get(p.membership_id) ?? "" : "", payModeLabel(p.mode), p.amount, p.note]),
    ]);
  } else {
    return new Response("Unknown export", { status: 404 });
  }
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${data.gym.name.replace(/[^\w-]+/g, "-").toLowerCase()}-${kind}-${today}.csv"`,
    },
  });
}
