"use client";

import { useEffect, useState } from "react";
import { useDispatcherSettings } from "../store/settingsStore";

/** True when animations should be cut back: the motion setting, or the system preference. */
export function useReducedMotion(): boolean {
  const motion = useDispatcherSettings((s) => s.motion);
  const [system, setSystem] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setSystem(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return motion === "reduced" || (motion === "system" && system);
}
