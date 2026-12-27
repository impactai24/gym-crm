"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Info } from "./icons";

const WIDTH = 280;

/** A small "i": the explanation shows only when it is pressed, so the page stays short. */
export function InfoTip({ about, children, className = "" }: { about: string; children: ReactNode; className?: string }) {
  const button = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ left: number; top?: number; bottom?: number } | null>(null);

  function toggle() {
    if (at) return setAt(null);
    const r = button.current!.getBoundingClientRect();
    const left = Math.min(Math.max(r.left - 20, 12), Math.max(12, window.innerWidth - WIDTH - 12));
    // In the lower part of the screen it opens upwards, clear of the bar at the bottom.
    setAt(r.bottom > window.innerHeight * 0.6 ? { left, bottom: window.innerHeight - r.top + 8 } : { left, top: r.bottom + 8 });
  }

  useEffect(() => {
    if (!at) return;
    const close = () => setAt(null);
    const outside = (e: Event) => {
      const t = e.target as Node;
      if (!card.current?.contains(t) && !button.current?.contains(t)) close();
    };
    // Esc closes only this card, not the dialog it may be sitting in.
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      close();
      button.current?.focus();
    };
    window.addEventListener("mousedown", outside, true);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("mousedown", outside, true);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", key, true);
    };
  }, [at]);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={`About: ${about}`}
        aria-expanded={Boolean(at)}
        onClick={toggle}
        className={`relative inline-flex size-6 shrink-0 items-center justify-center rounded-full align-middle transition-colors after:absolute after:-inset-2 ${at ? "bg-ink text-white" : "text-slate-500 hover:bg-accent hover:text-ink"} ${className}`}
      >
        <Info size={17} />
      </button>
      {at &&
        createPortal(
          <div ref={card} role="note" style={{ ...at, width: WIDTH }} className="tip-card fixed z-[70] rounded-[20px] bg-navy px-4 py-3 text-left text-[14px] font-normal leading-snug text-white">
            {children}
          </div>,
          document.body,
        )}
    </>
  );
}
