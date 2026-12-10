import { useEffect, useRef } from "react";
import type { StakePositionTrackedStep } from "../analytics/stakePositionEvents";
import { stakePositionPageKeyOf } from "../logic/stakePositionContent";

/** Tracks each page once per visit, not each time the position it shows is updated. */
export function useTrackStepOnEntry(
  trackedStep: StakePositionTrackedStep | null,
  trackStep: (step: StakePositionTrackedStep) => void,
) {
  const lastPageKey = useRef<string | null>(null);

  useEffect(() => {
    const pageKey = stakePositionPageKeyOf(trackedStep);
    if (pageKey === lastPageKey.current) return;
    lastPageKey.current = pageKey;
    if (trackedStep) trackStep(trackedStep);
  }, [trackStep, trackedStep]);
}
