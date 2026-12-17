import React, { useCallback, useEffect, useRef, useState } from "react";
import { selectIsLedgerSyncActive } from "@domain/entity-key-ring";
import { createIntent } from "@features/platform-device-intent";
import { useFeature } from "@features/platform-feature-flags";
import {
  acceptKeyRingResult,
  commitKeyRingTree,
  selectKeyRingSession,
  type AddMemberIntent,
  type AddMemberIntentInput,
  type AddMemberJobState,
  type KeyRingActivation,
  type KeyRingSession,
} from "@features/platform-key-ring";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { useWalletSyncUserState } from "LLD/features/WalletSync/components/WalletSyncContext";
import { useInitMemberCredentials } from "LLD/features/WalletSync/hooks/useInitMemberCredentials";
import { useKeyRingClient } from "LLD/features/WalletSync/hooks/useKeyRingClient";
import { trackLedgerSyncActivated } from "LLD/features/WalletSync/hooks/useOnTrustchainJoined";
import { addMemberIntentLWDDefinition } from "LLD/features/WalletSync/deviceIntents/addMemberIntent/intentLWDDefinition";
import { ledgerSyncResultOrder } from "LLD/features/WalletSync/deviceIntents/ledgerSyncResultOrder";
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

type Input = Readonly<{ isOffered: boolean; deviceSessionId: string | null }>;

/** Keep the session that opened the offer, even while waiting for the member key. */
export function useLedgerSyncActivation({ isOffered, deviceSessionId }: Input) {
  const dispatch = useDispatch();
  const client = useKeyRingClient();
  const session = useSelector(selectKeyRingSession);
  const { hasMemberKey } = useInitMemberCredentials();
  const hasTrustchain = useSelector(selectIsLedgerSyncActive);
  const { visualPending } = useWalletSyncUserState();
  const initialTimeout =
    useFeature("lldWalletSync")?.params?.watchConfig?.initialTimeout ||
    DEFAULT_WATCH_INITIAL_TIMEOUT;

  const [offer, setOffer] = useState<{ sessionId: string | null } | null>(null);
  const [run, setRun] = useState<"idle" | "running" | "abandoned">("idle");
  if (isOffered && !offer) setOffer({ sessionId: deviceSessionId });
  if (!isOffered && offer) {
    setOffer(null);
    setRun("idle");
  }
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

  const onResult = useCallback(
    (result: KeyRingActivation, runSession: KeyRingSession) => {
      const isAccepted = dispatch(acceptKeyRingResult(commitKeyRingTree(result.tree), runSession));
      if (!isAccepted || hasTrackedRef.current) return;
      hasTrackedRef.current = true;
      trackLedgerSyncActivated();
    },
    [dispatch],
  );

  const createRunIntent = useCallback(
    (): AddMemberIntent =>
      createIntent<AddMemberJobState, AddMemberIntentInput, undefined, KeyRingActivation>(
        addMemberIntentLWDDefinition,
        { session, client, resultOrder: ledgerSyncResultOrder },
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

  const activationRun =
    isRunMounted && offer ? (
      <LedgerSyncIntentRun
        createRunIntent={createRunIntent}
        onUserCancel={abandon}
        expectedSessionId={offer.sessionId}
      />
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
