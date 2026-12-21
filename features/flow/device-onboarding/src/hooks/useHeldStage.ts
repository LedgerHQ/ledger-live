import { useState } from "react";
import type { SetupScreenStage } from "../screens/Setup/types";
import { sameStage } from "../logic/unseededSetup";

/** Keeps the last stage on screen while the machine passes through a transient state. */
export function useHeldStage(
  stage: SetupScreenStage | null,
  holdsPrevious: boolean,
  fallback: SetupScreenStage | null = null,
): SetupScreenStage | null {
  const [heldStage, setHeldStage] = useState<SetupScreenStage | null>(null);

  if (stage && !sameStage(stage, heldStage)) setHeldStage(stage);
  else if (!stage && holdsPrevious && !heldStage && fallback) setHeldStage(fallback);
  else if (!stage && !holdsPrevious && heldStage) setHeldStage(null);

  return stage ?? (holdsPrevious ? (heldStage ?? fallback) : null);
}
