"use client";

import { useActionState } from "react";
import { loginAction } from "@/lib/actions";
import { RackScene } from "@/components/art";
import { FIELD, LABEL, PRIMARY } from "@/lib/look";
import { PasswordInput } from "@/components/password-input";

export default function LoginForm({ setupProblem, notice }: { setupProblem: string; notice: string }) {
  const [state, action, pending] = useActionState(loginAction, { error: "", login: "" });
  return (
    <div className="flex min-h-[100dvh] flex-col bg-white lg:flex-row">
      <div className="flex flex-col justify-end overflow-hidden bg-accent lg:gym-lines pt-6 lg:w-[56%] lg:justify-center lg:pt-0">
        <RackScene className="mx-auto w-full max-w-[420px] lg:max-w-[720px]" />
      </div>
      <div className="flex flex-1 flex-col px-5 pb-10 pt-7 lg:justify-center lg:px-16">
        <div className="mx-auto w-full max-w-[24rem]">
          <h1 className="font-display text-[34px] font-bold leading-none text-ink">Gym Manager</h1>
          <p className="mt-2 text-[16px] text-slate-600">Members, renewals and fees in one place.</p>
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
                className={`${FIELD} h-12 text-base`}
              />
              <label htmlFor="pw" className={`${LABEL} mt-4`}>
                Password
              </label>
              <PasswordInput id="pw" name="password" autoFocus={Boolean(state.login)} autoComplete="current-password" required className="h-12 text-base" />
              {(state.error || notice) && <p role="alert" className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] text-rose-700">{state.error || notice}</p>}
              <button disabled={pending} className={`${PRIMARY} mt-5 h-12 w-full text-base`}>
                {pending ? "Signing in…" : "Sign in"}
              </button>
            </>
          )}
          </form>
        </div>
      </div>
    </div>
  );
}
