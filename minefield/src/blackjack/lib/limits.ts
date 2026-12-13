/** Virtual table limits. The minimum and maximum apply to the starting bet of a round. */
export const TABLE_LIMITS = [
  { id: "casual", name: "Casual", min: 10, max: 1_000 },
  { id: "standard", name: "Standard", min: 10, max: 5_000 },
  { id: "high", name: "High roller", min: 100, max: 25_000 },
] as const;

export type LimitId = (typeof TABLE_LIMITS)[number]["id"];

export const DEFAULT_LIMIT: LimitId = "standard";

export const limitOf = (id: LimitId) => TABLE_LIMITS.find((limit) => limit.id === id) ?? TABLE_LIMITS[1];

export const isLimitId = (value: unknown): value is LimitId => TABLE_LIMITS.some((limit) => limit.id === value);

export const CHIPS = [10, 25, 50, 100, 500, 1_000] as const;

export const DECK_CHOICES = [1, 2, 6, 8] as const;
