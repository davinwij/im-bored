import type { UpgradeId } from "../types";

export interface UpgradeInfo {
  name: string;
  text: string;
}

export const UPGRADES: Record<UpgradeId, UpgradeInfo> = {
  line: { name: "New line", text: "One more line colour to draw with." },
  train: { name: "Locomotive", text: "One more train in the depot." },
  crossing: { name: "Bridge or tunnel", text: "One more token to cross water or a ridge." },
  carriage: { name: "Carriage", text: "+2 capacity: fit it to a train (6 to 8, then 8 to 12)." },
  speed: { name: "Faster trains", text: "All trains run 18% faster. Up to three times." },
  dwell: { name: "Quick doors", text: "Stops take a quarter less time. Up to three times." },
};
