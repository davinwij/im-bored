import { useSyncExternalStore } from "react";

const QUERY = "(pointer: fine)";

/** True on devices with a mouse or trackpad, where dragging cards feels natural. */
export function useFinePointer(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(QUERY);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
