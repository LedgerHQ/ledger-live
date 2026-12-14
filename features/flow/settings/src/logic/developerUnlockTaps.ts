export const DEVELOPER_UNLOCK_TAPS = 5;

export type DeveloperUnlockTapState = Readonly<{ count: number; unlocked: boolean }>;

/** Counts an unlock tap. `unlocked` is true only on the tap that reaches the threshold. */
export function nextDeveloperUnlockTapState(count: number): DeveloperUnlockTapState {
  if (count >= DEVELOPER_UNLOCK_TAPS) return { count, unlocked: false };
  const next = count + 1;
  return { count: next, unlocked: next === DEVELOPER_UNLOCK_TAPS };
}
