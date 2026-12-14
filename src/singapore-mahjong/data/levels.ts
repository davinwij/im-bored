import type { Level, Personality } from "../types/mahjong";

export const LEVELS: Record<Level, { name: string; text: string }> = {
  1: { name: "Beginner", text: "Plays mostly by feel and rarely defends." },
  2: { name: "Casual", text: "Keeps pairs and sequences, with the odd poor choice." },
  3: { name: "Intermediate", text: "Plays for speed and watches the discards." },
  4: { name: "Advanced", text: "Tracks tiles, builds patterns and avoids feeding you." },
  5: { name: "Expert", text: "Counts live tiles, reads your melds and switches to defense." },
  6: { name: "Grandmaster", text: "Looks a step ahead and weighs speed, value and safety." },
};
export const ALL_LEVELS: Level[] = [1, 2, 3, 4, 5, 6];
export const isLevel = (value: unknown): value is Level => ALL_LEVELS.includes(value as Level);

export const PERSONALITIES: Record<Personality, { name: string; text: string }> = {
  aggressor: { name: "The Aggressor", text: "Claims often and pushes for big hands." },
  defender: { name: "The Defender", text: "Discards safely and watches for danger." },
  strategist: { name: "The Strategist", text: "Balances speed and safety as the match goes." },
};
export const isPersonality = (value: unknown): value is Personality =>
  typeof value === "string" && value in PERSONALITIES;
