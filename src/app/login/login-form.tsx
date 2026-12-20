"use client";

import { useActionState } from "react";
import { loginAction } from "@/lib/actions";
import { CARD, FIELD, LABEL, PRIMARY } from "@/lib/look";
import { PasswordInput } from "@/components/password-input";

export default function LoginForm({ setupProblem, notice }: { setupProblem: string; notice: string }) {
  const [state, action, pending] = useActionState(loginAction, { error: "", phone: "" });
  return (
    <div className="dot-texture relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-4">
      <div className="pointer-events-none absolute -left-40 top-10 h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(255,237,213,0.9)_0%,transparent_70%)]" />
      <div className="pointer-events-none absolute -right-40 bottom-0 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(224,242,254,0.95)_0%,transparent_70%)]" />
      <div className="relative w-full max-w-[22rem]">
        <div className="mb-6 text-center">
          <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-accent text-white shadow-[0_12px_24px_-12px_rgba(2,132,199,0.9)]">
            <svg viewBox="0 0 64 64" className="size-9" aria-hidden="true">
              <g fill="currentColor">
                <rect x="10" y="22" width="8" height="20" rx="3" />
                <rect x="46" y="22" width="8" height="20" rx="3" />
                <rect x="4" y="27" width="6" height="10" rx="2" />
                <rect x="54" y="27" width="6" height="10" rx="2" />
                <rect x="18" y="29" width="28" height="6" rx="2" />
              </g>
            </svg>
          </span>
          <h1 className="font-display text-[30px] font-bold leading-tight tracking-[-0.04em] text-ink">
            Gym{" "}
            <span className="bg-gradient-to-r from-[#0EA5E9] via-[#7FA05C] to-[#F59E0B] bg-clip-text text-transparent">Manager</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500">Members, renewals and fees in one place.</p>
        </div>
        <form action={action} className={`${CARD} p-6`}>
          {setupProblem ? (
            <p className="text-sm text-slate-600">
              The server is not set up yet. <b className="text-navy">{setupProblem}</b> Add it in the environment (.env.local on a computer, or the project settings on Vercel), then restart or redeploy.
            </p>
          ) : (
            <>
              <label htmlFor="phone" className={LABEL}>
                Mobile number
              </label>
              <input
                id="phone"
                name="phone"
                key={state.phone}
                defaultValue={state.phone}
                type="tel"
                inputMode="numeric"
                autoComplete="username"
                placeholder="10-digit number"
                required
                className={`${FIELD} h-12 text-base`}
              />
              <label htmlFor="pw" className={`${LABEL} mt-4`}>
                Password
              </label>
              <PasswordInput id="pw" name="password" autoFocus={Boolean(state.phone)} autoComplete="current-password" required className="h-12 text-base" />
              {(state.error || notice) && <p role="alert" className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] text-rose-700">{state.error || notice}</p>}
              <button disabled={pending} className={`${PRIMARY} mt-5 h-12 w-full text-base`}>
                {pending ? "Signing in…" : "Sign in"}
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
