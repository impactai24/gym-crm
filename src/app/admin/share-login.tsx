"use client";

import { useState } from "react";
import { Copy, MessageCircle } from "lucide-react";
import { SECONDARY } from "@/lib/look";
import { loginMessage } from "@/lib/login-share";
import { fmtPhone } from "@/lib/phone";
import { waLink } from "@/lib/whatsapp";

/** Shows a login once (the password is not kept anywhere readable) with buttons to send or copy it. */
export function ShareLogin({ name, gym, phone, password }: { name: string; gym: string; phone: string; password: string }) {
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  const url = typeof window === "undefined" ? "" : `${window.location.origin}/login`;
  const text = loginMessage({ name, gym, phone, password, url });
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-navy/10">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[14px]">
        <dt className="text-slate-500">Mobile</dt>
        <dd className="font-semibold text-navy">{fmtPhone(phone)}</dd>
        <dt className="text-slate-500">Password</dt>
        <dd className="font-mono text-[15px] font-semibold tracking-wide text-navy">{password}</dd>
      </dl>
      <p className="mt-2 text-xs text-slate-500">Send it now: the password can&apos;t be shown again. You can always set a new one.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <a href={waLink(phone, text)} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-sm font-semibold text-white hover:bg-[#1ebe5b]">
          <MessageCircle size={16} /> Send on WhatsApp
        </a>
        <button
          type="button"
          className={`${SECONDARY} h-11`}
          onClick={async () => {
            const ok = await copyText(text);
            setCopied(ok ? "yes" : "no");
            if (ok) setTimeout(() => setCopied(""), 2500);
          }}
        >
          <Copy size={15} /> {copied === "yes" ? "Copied" : "Copy message"}
        </button>
      </div>
      {copied === "no" && (
        <p role="alert" className="mt-2 text-xs text-rose-700">
          Could not copy on this phone. Press and hold the message below to copy it.
        </p>
      )}
      {copied === "no" && <p className="mt-2 select-all whitespace-pre-line rounded-xl bg-slate-50 p-3 text-[13px] text-slate-700">{text}</p>}
    </div>
  );
}

/** Copies text; false when the browser refuses (old phones, or a page not opened over https). */
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the older way
  }
  try {
    const box = document.createElement("textarea");
    box.value = text;
    box.style.position = "fixed";
    box.style.opacity = "0";
    document.body.appendChild(box);
    box.select();
    const ok = document.execCommand("copy");
    box.remove();
    return ok;
  } catch {
    return false;
  }
}
