import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DISPATCHER_PROFILE_KEY } from "../../lib/storageKeys";
import { ACHIEVEMENTS } from "../data/achievements";
import { CHALLENGES } from "../data/challenges";
import { isMapId } from "../data/maps";
import { emptyProfile, recordRun, unlock, type Profile, type RunSummary } from "../engine/progress";

interface ProfileState {
  profile: Profile;
  record: (run: RunSummary) => void;
  /** Returns the ids that were not unlocked before. */
  unlock: (ids: string[]) => string[];
  reset: () => void;
}

const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0);

/** Rebuilds a profile from saved data, dropping anything malformed. */
export function cleanProfile(value: unknown): Profile {
  const d = (value ?? {}) as Partial<Profile>;
  const out = emptyProfile();
  for (const key of ["games", "deliveries", "bestScore", "longestSurvival", "mostStations", "mostTrains"] as const) out[key] = num(d[key]);
  for (const [id, score] of Object.entries(d.bestByMap ?? {})) if (isMapId(id) && typeof score === "number") out.bestByMap[id] = num(score);
  for (const [id, rec] of Object.entries(d.challenges ?? {})) {
    if (!CHALLENGES.some((c) => c.id === id) || !rec) continue;
    const medal = Math.min(3, Math.round(num(rec.medal)));
    if (medal > 0) out.challenges[id] = { medal, bestTime: num(rec.bestTime) };
  }
  for (const [date, score] of Object.entries(d.daily ?? {})) if (/^\d{4}-\d{2}-\d{2}$/.test(date)) out.daily[date] = num(score);
  for (const [id, at] of Object.entries(d.achievements ?? {})) if (ACHIEVEMENTS.some((a) => a.id === id)) out.achievements[id] = num(at);
  return out;
}

export const useDispatcherProfile = create<ProfileState>()(
  persist(
    (set, get) => ({
      profile: emptyProfile(),
      record: (run) => set((s) => ({ profile: recordRun(s.profile, run) })),
      unlock: (ids) => {
        const { profile, added } = unlock(get().profile, ids, Date.now());
        if (added.length) set({ profile });
        return added;
      },
      reset: () => set({ profile: emptyProfile() }),
    }),
    {
      name: DISPATCHER_PROFILE_KEY,
      skipHydration: true,
      partialize: ({ profile }) => ({ profile }),
      merge: (saved, current) => ({ ...current, profile: cleanProfile((saved as { profile?: unknown } | undefined)?.profile) }),
    },
  ),
);
