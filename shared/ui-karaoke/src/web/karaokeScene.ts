export type KaraokeStep = Readonly<{ kind: "phrase"; index: number }> | Readonly<{ kind: "final" }>;

export type KaraokeScene =
  | Readonly<{ kind: "phrase"; index: number }>
  | Readonly<{ kind: "waitingForAction"; index: number }>
  | Readonly<{ kind: "final" }>;

export const FIRST_KARAOKE_STEP: KaraokeStep = { kind: "phrase", index: 0 };

export function nextKaraokeStep(step: KaraokeStep, phraseCount: number): KaraokeStep {
  if (step.kind === "final") return step;
  const nextIndex = step.index + 1;
  return nextIndex < phraseCount ? { kind: "phrase", index: nextIndex } : { kind: "final" };
}

export function toKaraokeScene(
  step: KaraokeStep,
  phraseCount: number,
  hasAction: boolean,
): KaraokeScene {
  if (step.kind === "final") return step;
  const isLastPhrase = step.index >= phraseCount - 1;
  return isLastPhrase && hasAction ? { kind: "waitingForAction", index: step.index } : step;
}

export function shownIndexOf(step: KaraokeStep, phraseCount: number): number {
  return step.kind === "final" ? phraseCount : step.index;
}

export const FINAL_READING_MS = 2000;

export type KaraokeGlow = Readonly<{
  showTop: boolean;
  showBottom: boolean;
  delayMs: number;
}>;

export function glowOfScene(scene: KaraokeScene, isBottomGlowDue: boolean): KaraokeGlow {
  switch (scene.kind) {
    case "phrase":
      return { showTop: true, showBottom: false, delayMs: 0 };
    case "waitingForAction":
      return { showTop: false, showBottom: isBottomGlowDue, delayMs: 0 };
    case "final":
      return { showTop: false, showBottom: true, delayMs: FINAL_READING_MS };
  }
}

/** The wait before a phrase gives way to the next step; a list shorter than the phrases repeats its last wait. */
export function autoAdvanceDelayOf(
  autoAdvanceMs: number | readonly number[] | undefined,
  phraseIndex: number,
): number | undefined {
  if (typeof autoAdvanceMs !== "object") return autoAdvanceMs;
  return autoAdvanceMs[Math.min(phraseIndex, autoAdvanceMs.length - 1)];
}
