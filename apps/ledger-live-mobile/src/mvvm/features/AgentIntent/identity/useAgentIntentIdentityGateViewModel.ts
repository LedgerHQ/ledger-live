import { useEffect, useRef, useState } from "react";
import { useFeature } from "@features/platform-feature-flags";
import { useApp18IdentityStep } from "./useApp18IdentityStep";

export type AgentIntentIdentityGateStatus = "open" | "loading" | "prompt" | "failed";

export function useAgentIntentIdentityGateViewModel() {
  const isAuthEnabled = useFeature("lwmAgentIntentAuth")?.enabled === true;
  const isGateRequired = isAuthEnabled && process.env.MSW_ENABLED !== "true";
  const { state, start, cancel, element } = useApp18IdentityStep();
  const hasStarted = useRef(false);
  const [hasBeenActive, setHasBeenActive] = useState(false);
  if (state.status !== "idle" && !hasBeenActive) setHasBeenActive(true);

  useEffect(() => {
    if (!isGateRequired || hasStarted.current) return;
    hasStarted.current = true;
    void start();
  }, [isGateRequired, start]);

  useEffect(() => cancel, [cancel]);

  return { status: getStatus(isGateRequired, hasBeenActive, state.status), element, start };
}

function getStatus(
  isGateRequired: boolean,
  hasBeenActive: boolean,
  identityStatus: ReturnType<typeof useApp18IdentityStep>["state"]["status"],
): AgentIntentIdentityGateStatus {
  if (!isGateRequired || identityStatus === "ready") return "open";
  if (identityStatus === "failed") return "failed";
  if (identityStatus === "idle" && hasBeenActive) return "prompt";
  return "loading";
}
