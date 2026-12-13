"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * A control with a tooltip that opens on hover, keyboard focus or a tap.
 * Tapping elsewhere closes it.
 */
export function useTip() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  /** Slides the tooltip sideways so it stays on screen. */
  const place = () => {
    const tip = ref.current?.querySelector<HTMLElement>(".ad-tip");
    if (!tip) return;
    tip.style.setProperty("--tip-dx", "0px");
    const rect = tip.getBoundingClientRect();
    const margin = 8;
    const dx = rect.left < margin ? margin - rect.left : rect.right > window.innerWidth - margin ? window.innerWidth - margin - rect.right : 0;
    tip.style.setProperty("--tip-dx", `${dx}px`);
  };

  useEffect(() => {
    if (open) place();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  return { open, setOpen, ref, hostProps: { onPointerEnter: place, onFocus: place } };
}

export function Tip({ title, meta, children }: { title: string; meta?: string; children: ReactNode }) {
  return (
    <span className="ad-tip" role="tooltip">
      <span className="ad-title block text-sm font-bold text-accent">{title}</span>
      {meta && <span className="block text-[0.7rem] font-semibold text-muted first-letter:uppercase">{meta}</span>}
      <span className="mt-1 block">{children}</span>
    </span>
  );
}
