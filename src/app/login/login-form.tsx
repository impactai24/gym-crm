"use client";

import { useActionState } from "react";
import { loginAction } from "@/lib/actions";
import { RackScene } from "@/components/art";
import { CARD, FIELD, LABEL, PRIMARY } from "@/lib/look";
import { PasswordInput } from "@/components/password-input";

export default function LoginForm({ setupProblem, notice }: { setupProblem: string; notice: string }) {
  const [state, action, pending] = useActionState(loginAction, { error: "", login: "" });
  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center gap-6 px-4 py-10 lg:flex-row lg:gap-20">
      <RackScene className="w-full max-w-[320px] lg:max-w-[520px]" />
      <div className="page-in w-full max-w-[23rem]">
        <div className={`${CARD} p-6`}>
          <h1 className="font-display text-[32px] font-semibold leading-[1.02] text-ink">Gym Manager</h1>
          <p className="mt-1.5 text-[15px] text-slate-500">Members, renewals and fees in one place.</p>
          <form action={action} className="mt-6">
          {setupProblem ? (
            <p className="text-sm text-slate-600">
              The server is not set up yet. <b className="text-navy">{setupProblem}</b> Add it in the environment (.env.local on a computer, or the project settings on Vercel), then restart or redeploy.
            </p>
          ) : (
            <>
              <label htmlFor="login" className={LABEL}>
                Mobile number or email
              </label>
              <input
                id="login"
                name="login"
                key={state.login}
                defaultValue={state.login}
                type="text"
                inputMode="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="username"
                placeholder="Mobile number or email"
                required
                className={`${FIELD} h-11 text-base`}
              />
              <label htmlFor="pw" className={`${LABEL} mt-4`}>
                Password
              </label>
              <PasswordInput id="pw" name="password" autoFocus={Boolean(state.login)} autoComplete="current-password" required className="h-11 text-base" />
              {(state.error || notice) && <p role="alert" className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[14px] text-rose-700">{state.error || notice}</p>}
              <button disabled={pending} className={`${PRIMARY} mt-5 !h-11 w-full !text-[16px]`}>
                {pending ? "Signing in…" : "Sign in"}
              </button>
            </>
          )}
          </form>
        </div>
      </div>
    </main>
  );
}
