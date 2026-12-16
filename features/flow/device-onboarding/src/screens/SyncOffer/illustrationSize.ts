import type { SyncOfferPhase } from "./types";

/** Every phase centers its animation in this box, so the title keeps its height. */
export const illustrationBoxSize = 96;

const canvasSizes = { synchronizing: 72, success: 76 } as const;
const largestCanvas = Math.max(...Object.values(canvasSizes));

/** The two status animations are drawn on canvases of different sizes: one scale evens out their artwork. */
export function illustrationSize(phase: SyncOfferPhase): number {
  if (phase === "offer") return illustrationBoxSize;
  return Math.round((canvasSizes[phase] * illustrationBoxSize) / largestCanvas);
}
