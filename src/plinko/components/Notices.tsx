"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Trophy, Unlock } from "lucide-react";
import { useEffect } from "react";
import { playSound } from "../hooks/useSound";
import { usePlinkoProfile, type Notice } from "../store/profileStore";

const SHOWN_FOR_MS = 4500;

function Toast({ notice }: { notice: Notice }) {
  const dismiss = usePlinkoProfile((s) => s.dismissNotice);
  useEffect(() => {
    playSound("newBest");
    const id = setTimeout(() => dismiss(notice.key), SHOWN_FOR_MS);
    return () => clearTimeout(id);
  }, [notice.key, dismiss]);

  return (
    <motion.div
      className="pl-toast"
      layout
      initial={{ opacity: 0, y: -18, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10 }}
    >
      {notice.kind === "achievement" ? (
        <Trophy className="size-5 shrink-0 text-star" aria-hidden="true" />
      ) : (
        <Unlock className="size-5 shrink-0 text-star" aria-hidden="true" />
      )}
      <div>
        <b>{notice.kind === "achievement" ? `Achievement: ${notice.title}` : notice.title}</b>
        <span>{notice.text}</span>
      </div>
    </motion.div>
  );
}

/** Pops up each achievement and ball unlock, one after another. */
export function Notices() {
  const notices = usePlinkoProfile((s) => s.notices);
  return (
    <div className="pl-toasts" role="status" aria-live="polite">
      <AnimatePresence>
        {notices.slice(0, 2).map((n) => (
          <Toast key={n.key} notice={n} />
        ))}
      </AnimatePresence>
    </div>
  );
}
