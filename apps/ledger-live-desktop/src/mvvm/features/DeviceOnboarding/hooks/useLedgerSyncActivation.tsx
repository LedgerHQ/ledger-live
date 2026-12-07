import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createIntent, type DeviceConnectionParams } from "@features/platform-device-intent";
import { useFeature } from "@features/platform-feature-flags";
import {
  acceptLedgerSyncResult,
  type AddMemberIntent,
  type AddMemberIntentInput,
  type AddMemberJobState,
} from "@features/platform-intent-wallet-sync";
import { setTrustchain, trustchainSelector } from "@ledgerhq/ledger-key-ring-protocol/store";
import type { MemberCredentials, TrustchainResult } from "@ledgerhq/ledger-key-ring-protocol/types";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { useWalletSyncUserState } from "LLD/features/WalletSync/components/WalletSyncContext";
import { useInitMemberCredentials } from "LLD/features/WalletSync/hooks/useInitMemberCredentials";
import { trackLedgerSyncActivated } from "LLD/features/WalletSync/hooks/useOnTrustchainJoined";
import { addMemberIntentLWDDefinition } from "LLD/features/WalletSync/deviceIntents/addMemberIntent/intentLWDDefinition";
import { ledgerSyncResultOrder } from "LLD/features/WalletSync/deviceIntents/ledgerSyncResultOrder";
import { LedgerSyncIntentRun } from "LLD/features/WalletSync/deviceIntents/LedgerSyncIntentRun";
import { useCreateSessionSdk } from "LLD/features/WalletSync/deviceIntents/useCreateSessionSdk";

export type LedgerSyncActivationStatus =
  | "idle"
  | "running"
  | "synchronizing"
  | "success"
  | "abandoned";

const DEFAULT_WATCH_INITIAL_TIMEOUT = 1000;
const VISUAL_PENDING_TIMEOUT = 1000;
const SETTLE_MARGIN = 500;

/**
 * Runs the Ledger Sync add member intent on the device the funnel already connected, without the
 * Wallet Sync drawer. Render `activationRun` while the funnel shows the activation.
 * `funnelSessionId` is the funnel's current DMK session: the run connects to it and to no other.
 */
export function useLedgerSyncActivation(funnelSessionId?: string) {
  const dispatch = useDispatch();
  const createSessionSdk = useCreateSessionSdk();
  const { memberCredentials } = useInitMemberCredentials();
  const trustchain = useSelector(trustchainSelector);
  const { visualPending } = useWalletSyncUserState();
  const initialTimeout =
    useFeature("lldWalletSync")?.params?.watchConfig?.initialTimeout ||
    DEFAULT_WATCH_INITIAL_TIMEOUT;

  const [run, setRun] = useState<"idle" | "running" | "abandoned">("idle");
  const [hasSettled, setHasSettled] = useState(false);
  const [hasSucceeded, setHasSucceeded] = useState(false);
  const hasTrackedRef = useRef(false);
  const hasTrustchain = Boolean(trustchain?.rootId);
  const deviceConnectionParams = useMemo<DeviceConnectionParams>(
    () => ({ acceptedDeviceModelIds: [], targetSessionId: funnelSessionId }),
    [funnelSessionId],
  );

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
    (result: TrustchainResult, runCredentials: MemberCredentials) => {
      const isAccepted = dispatch(
        acceptLedgerSyncResult(setTrustchain(result.trustchain), runCredentials),
      );
      if (!isAccepted || hasTrackedRef.current) return;
      hasTrackedRef.current = true;
      trackLedgerSyncActivated();
    },
    [dispatch],
  );

  const createRunIntent = useCallback(
    (credentials: MemberCredentials) => (): AddMemberIntent =>
      createIntent<AddMemberJobState, AddMemberIntentInput, undefined, TrustchainResult>(
        addMemberIntentLWDDefinition,
        {
          memberCredentials: credentials,
          currentTrustchain: trustchain ?? undefined,
          createSessionSdk,
          resultOrder: ledgerSyncResultOrder,
        },
        {
          onResult: result => onResult(result, credentials),
          onJobStateChanged: jobState => {
            if (jobState.type === "failed") abandon();
          },
        },
      ),
    [abandon, createSessionSdk, onResult, trustchain],
  );

  const hasReachedSuccess = isSynchronizing && hasSettled && !visualPending;
  if (hasReachedSuccess && !hasSucceeded) setHasSucceeded(true);

  const status = getStatus({
    run,
    isSynchronizing,
    hasSucceeded: hasSucceeded || hasReachedSuccess,
  });
  const isRunMounted = run === "running" && !hasTrustchain && memberCredentials !== null;

  const activationRun =
    isRunMounted && memberCredentials ? (
      <LedgerSyncIntentRun
        createRunIntent={createRunIntent(memberCredentials)}
        onUserCancel={abandon}
        deviceConnectionParams={deviceConnectionParams}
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
