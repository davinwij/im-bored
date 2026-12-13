/** An action the rules don't allow. The message is safe to show the player. */
export class GameError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GameError";
  }
}

export function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new GameError(message);
}
