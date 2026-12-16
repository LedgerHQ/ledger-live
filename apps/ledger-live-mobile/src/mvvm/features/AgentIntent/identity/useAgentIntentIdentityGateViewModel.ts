import { useCallback, useEffect, useRef, useState } from "react";
import { useFeature } from "@features/platform-feature-flags";
import { useApp18IdentityStep } from "./useApp18IdentityStep";

export type AgentIntentIdentityGateStatus = "open" | "loading" | "prompt" | "failed";

type RestoreStatus = "restoring" | "restored" | "failed";

export function useAgentIntentIdentityGateViewModel() {
  const isAuthEnabled = useFeature("lwmAgentIntentAuth")?.enabled === true;
  const isGateRequired = isAuthEnabled && process.env.MSW_ENABLED !== "true";
  const { restore } = useApp18IdentityStep();
  const [restoreStatus, setRestoreStatus] = useState<RestoreStatus>("restoring");
  const hasStarted = useRef(false);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const start = useCallback(async () => {
    setRestoreStatus("restoring");
    const status = await restore().then(
      (): RestoreStatus => "restored",
      (): RestoreStatus => "failed",
    );
    if (isMounted.current) setRestoreStatus(status);
  }, [restore]);

  useEffect(() => {
    if (!isGateRequired || hasStarted.current) return;
    hasStarted.current = true;
    void start();
  }, [isGateRequired, start]);

  return { status: getStatus(isGateRequired, restoreStatus), start };
}

function getStatus(
  isGateRequired: boolean,
  restoreStatus: RestoreStatus,
): AgentIntentIdentityGateStatus {
  if (!isGateRequired || restoreStatus === "restored") return "open";
  return restoreStatus === "failed" ? "failed" : "loading";
}
