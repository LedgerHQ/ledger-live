import React, { useCallback, useEffect, useRef, useState } from "react";
import { selectIsLedgerSyncActive } from "@domain/entity-key-ring";
import { createIntent } from "@features/platform-device-intent";
import { useFeature } from "@features/platform-feature-flags";
import {
  buildAddMemberIntentInput,
  trackLedgerSyncActivated,
  useLedgerSyncResultAcceptance,
  useWalletSyncUserState,
} from "@features/platform-ledger-sync";
import {
  selectKeyRingSession,
  type AddMemberIntent,
  type AddMemberIntentInput,
  type AddMemberJobState,
  type KeyRingActivation,
  type KeyRingSession,
} from "@features/platform-key-ring";
import { useSelector } from "LLD/hooks/redux";
import { useInitMemberCredentials } from "LLD/features/WalletSync/hooks/useInitMemberCredentials";
import { useKeyRingClient } from "LLD/features/WalletSync/hooks/useKeyRingClient";
import {
  AnalyticsFlow,
  walletSyncEntryFlowProperties,
} from "LLD/features/WalletSync/hooks/useLedgerSyncAnalytics";
import { addMemberIntentLWDDefinition } from "LLD/features/WalletSync/deviceIntents/addMemberIntent/intentLWDDefinition";
import { LedgerSyncIntentRun } from "LLD/features/WalletSync/deviceIntents/LedgerSyncIntentRun";

export type LedgerSyncActivationStatus =
  | "idle"
  | "running"
  | "synchronizing"
  | "success"
  | "abandoned";

export type LedgerSyncActivation = ReturnType<typeof useLedgerSyncActivation>;

const DEFAULT_WATCH_INITIAL_TIMEOUT = 1000;
const VISUAL_PENDING_TIMEOUT = 1000;
const SETTLE_MARGIN = 500;

/**
 * Runs the Ledger Sync add member intent on the device the funnel already connected, without the
 * Wallet Sync drawer. Render `activationRun` while the funnel shows the activation.
 */
export function useLedgerSyncActivation() {
  const client = useKeyRingClient();
  const session = useSelector(selectKeyRingSession);
  const { hasMemberKey } = useInitMemberCredentials();
  const hasTrustchain = useSelector(selectIsLedgerSyncActive);
  const { visualPending } = useWalletSyncUserState();
  const initialTimeout =
    useFeature("lldWalletSync")?.params?.watchConfig?.initialTimeout ||
    DEFAULT_WATCH_INITIAL_TIMEOUT;

  const [run, setRun] = useState<"idle" | "running" | "abandoned">("idle");
  const [hasSettled, setHasSettled] = useState(false);
  const [hasSucceeded, setHasSucceeded] = useState(false);
  const hasTrackedRef = useRef(false);

  const start = useCallback(() => {
    hasTrackedRef.current = false;
    setHasSettled(false);
    setHasSucceeded(false);
    setRun("running");
  }, []);
  const abandon = useCallback(() => setRun("abandoned"), []);

  const isSynchronizing = run === "running" && hasTrustchain;

  useEffect(() => {
    if (!isSynchronizing) return;
    const timeout = setTimeout(
      () => setHasSettled(true),
      initialTimeout + VISUAL_PENDING_TIMEOUT + SETTLE_MARGIN,
    );
    return () => clearTimeout(timeout);
  }, [isSynchronizing, initialTimeout]);

  const { accept } = useLedgerSyncResultAcceptance<KeyRingActivation>();

  const onResult = useCallback(
    (result: KeyRingActivation, runSession: KeyRingSession) => {
      const isAccepted = accept(result.tree, runSession, result);
      if (!isAccepted || hasTrackedRef.current) return;
      hasTrackedRef.current = true;
      trackLedgerSyncActivated(walletSyncEntryFlowProperties(AnalyticsFlow));
    },
    [accept],
  );

  const createRunIntent = useCallback(
    (): AddMemberIntent =>
      createIntent<AddMemberJobState, AddMemberIntentInput, undefined, KeyRingActivation>(
        addMemberIntentLWDDefinition,
        buildAddMemberIntentInput({ session, client, allowTreeCreation: true }),
        {
          onResult: result => onResult(result, session),
          onJobStateChanged: jobState => {
            if (jobState.type === "failed") abandon();
          },
        },
      ),
    [abandon, client, onResult, session],
  );

  const hasReachedSuccess = isSynchronizing && hasSettled && !visualPending;
  if (hasReachedSuccess && !hasSucceeded) setHasSucceeded(true);

  const status = getStatus({
    run,
    isSynchronizing,
    hasSucceeded: hasSucceeded || hasReachedSuccess,
  });
  const isRunMounted = run === "running" && !hasTrustchain && hasMemberKey;

  const activationRun = isRunMounted ? (
    <LedgerSyncIntentRun createRunIntent={createRunIntent} onUserCancel={abandon} />
  ) : null;

  return { status, start, activationRun };
}

/** Success sticks until the next run: the background sync may go pending again while the user waits. */
function getStatus({
  run,
  isSynchronizing,
  hasSucceeded,
}: {
  run: "idle" | "running" | "abandoned";
  isSynchronizing: boolean;
  hasSucceeded: boolean;
}): LedgerSyncActivationStatus {
  if (run !== "running") return run;
  if (!isSynchronizing) return "running";
  return hasSucceeded ? "success" : "synchronizing";
}
