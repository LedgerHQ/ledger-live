import { useCallback, useRef, useState } from "react";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { useDispatch } from "LLD/hooks/redux";
import { completeSeededOnboarding } from "../utils/completeSeededOnboarding";
import { useCompletionLanding } from "./useCompletionLanding";

type Input = Readonly<{
  device: Device | null;
  wasReadOnlyAtEntry: boolean;
}>;

/** The one way out of the Ledger Sync offer of a seeded funnel: the completion, then the landing. */
export function useSeededSyncOfferFinish({ device, wasReadOnlyAtEntry }: Input): () => void {
  const dispatch = useDispatch();
  const finishedRef = useRef(false);
  const [hasCompleted, setHasCompleted] = useState(false);

  useCompletionLanding({ hasCompleted, wasReadOnlyAtEntry });

  return useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    completeSeededOnboarding({ dispatch, device, wasReadOnlyAtEntry });
    setHasCompleted(true);
  }, [device, dispatch, wasReadOnlyAtEntry]);
}
