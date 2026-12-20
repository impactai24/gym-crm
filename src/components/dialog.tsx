"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { PLAIN, PRIMARY } from "@/lib/look";
import type { Result } from "@/lib/actions";

/** Bottom sheet on a phone, centred card on a computer. Esc or a click outside closes it. */
export function Dialog({
  title,
  sub,
  onClose,
  children,
  footer,
  wide,
  onSubmit,
}: {
  title: string;
  sub?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  onSubmit?: (e: React.FormEvent) => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  const Box = onSubmit ? "form" : "div";
  return (
    <div className="dialog-overlay fixed inset-0 z-50 flex items-end justify-center bg-navy/40 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={onClose}>
      <Box
        onSubmit={onSubmit}
        onMouseDown={(e: React.MouseEvent) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        noValidate
        className={`dialog-card flex max-h-[94dvh] w-full ${wide ? "max-w-2xl" : "max-w-lg"} flex-col overflow-hidden rounded-t-[28px] bg-paper-soft shadow-[0_30px_80px_-30px_rgba(16,42,67,0.5)] sm:rounded-[28px]`}
      >
        <div className="flex items-start justify-between gap-3 px-6 pb-2 pt-5">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-navy">{title}</h2>
            {sub && <div className="mt-0.5 text-sm text-slate-500">{sub}</div>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-navy/70 ring-1 ring-navy/10 hover:text-navy">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-6 pb-6 pt-3">{children}</div>
        {footer && <div className="pb-safe flex flex-wrap justify-end gap-2 border-t border-navy/[0.06] bg-white/70 px-6 py-4">{footer}</div>}
      </Box>
    </div>
  );
}

export function DialogButtons({ onClose, busy, label, disabled }: { onClose: () => void; busy: boolean; label: string; disabled?: boolean }) {
  return (
    <>
      <button type="button" onClick={onClose} className={PLAIN}>
        Cancel
      </button>
      <button type="submit" disabled={busy || disabled} className={PRIMARY}>
        {busy ? "Saving…" : label}
      </button>
    </>
  );
}

/** An error message. It scrolls itself into view: on a phone it is often below the keyboard or the fold. */
export function Problem({ message }: { message?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (message) ref.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [message]);
  if (!message) return null;
  return (
    <p ref={ref} role="alert" className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] text-rose-700">
      {message}
    </p>
  );
}

/** Runs a server action, keeps "Saving…" and the error message, and refreshes the page on success. */
export function useRun() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run<T extends object>(fn: () => Promise<Result<T>>): Promise<({ ok: true } & T) | null> {
    setBusy(true);
    setError("");
    try {
      const res = await fn();
      if (!res.ok) {
        setError(res.error);
        return null;
      }
      router.refresh();
      return res;
    } catch {
      setError("Could not reach the server. Check the internet and try again.");
      return null;
    } finally {
      setBusy(false);
    }
  }
  return { run, busy, error, setError };
}

/** A two-step delete: the first press asks, the second does it. */
export function ConfirmButton({
  label,
  confirmLabel = "Yes, delete",
  question,
  onConfirm,
  className,
}: {
  label: ReactNode;
  confirmLabel?: string;
  question: string;
  onConfirm: () => void | Promise<void>;
  className: string;
}) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!asking) {
    return (
      <button type="button" className={className} onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  }
  // Thumb-sized on touch screens: a wrong tap here deletes something.
  const size = "inline-flex h-7 items-center rounded-lg px-2.5 font-semibold [@media(pointer:coarse)]:h-9 [@media(pointer:coarse)]:px-3.5 [@media(pointer:coarse)]:text-[13px]";
  return (
    <span className="inline-flex flex-wrap items-center gap-2 rounded-xl bg-rose-50 px-2.5 py-1.5 text-xs text-rose-800 ring-1 ring-rose-200">
      <span>{question}</span>
      <button
        type="button"
        disabled={busy}
        className={`${size} bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-60`}
        onClick={async () => {
          setBusy(true);
          try {
            await onConfirm();
          } finally {
            setBusy(false);
            setAsking(false);
          }
        }}
      >
        {busy ? "Wait…" : confirmLabel}
      </button>
      <button type="button" disabled={busy} className={`${size} text-rose-800 hover:bg-rose-100`} onClick={() => setAsking(false)}>
        No
      </button>
    </span>
  );
}
