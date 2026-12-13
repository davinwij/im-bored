"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Palette } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { applyTheme, THEMES, type ThemeId } from "@/lib/themes";
import { useSettings } from "@/store/settings";
import { Button } from "./Button";

/** Switches theme, wiping the new colors outward from the point given. */
function switchTheme(theme: ThemeId, x: number, y: number) {
  const update = () => {
    applyTheme(theme);
    useSettings.getState().setTheme(theme);
  };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Browsers without view transitions switch instantly.
  if (reduceMotion || typeof document.startViewTransition !== "function") return update();

  document.documentElement.style.setProperty("--wipe-x", `${x}px`);
  document.documentElement.style.setProperty("--wipe-y", `${y}px`);
  document.startViewTransition(() => flushSync(update));
}

export function ThemePicker() {
  const current = useSettings((s) => s.theme);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const choose = (theme: ThemeId, event: MouseEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setOpen(false);
    switchTheme(theme, box.left + box.width / 2, box.top + box.height / 2);
  };

  return (
    <div ref={root} className="relative">
      <Button
        iconOnly
        aria-label="Theme"
        title="Theme"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Palette className="size-5" />
      </Button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            className="absolute top-12 right-0 z-30 grid w-72 max-w-[calc(100vw-1.5rem)] origin-top-right grid-cols-2 gap-1.5 rounded-2xl border border-line bg-surface p-2 shadow-pop"
          >
            {THEMES.map((theme) => (
              <button
                key={theme.id}
                type="button"
                aria-pressed={theme.id === current}
                onClick={(event) => choose(theme.id, event)}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border-2 border-transparent px-2.5 py-2 text-sm font-semibold hover:bg-surface-2 aria-pressed:border-accent aria-pressed:bg-surface-2"
              >
                <span className="flex -space-x-1.5" aria-hidden="true">
                  {theme.swatch.map((color) => (
                    <span
                      key={color}
                      className="size-4 rounded-full ring-1 ring-black/25"
                      style={{ background: color }}
                    />
                  ))}
                </span>
                {theme.name}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
