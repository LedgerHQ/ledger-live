import { useCallback, useEffect, useMemo, useRef } from "react";
import type { CryptoOrTokenCurrencyId } from "@domain/entity-currency";
import type { VerifyAddressIntentResult } from "@features/platform-intent-verify-address";
import { track, trackPage } from "@shared/analytics";
import { endOperation, useOperation } from "@shared/observability-operations-react";
import { RECEIVE_VERIFY_ADDRESS_OPERATION } from "../logic/receiveOperations";
import { toVerifyAddressOperationStatus } from "../logic/toVerifyAddressOperationStatus";
import { RECEIVE_PAGES, receiveEventProps } from "../tracking";
import type {
  VerifyAddressDeviceFlowFailure,
  VerifyAddressOutcome,
  VerifyAddressTracking,
} from "../types";

type ResultOutcome = Extract<
  VerifyAddressOutcome,
  "verified" | "cancelled" | "mismatch" | "unsupported"
>;

/** The device's other answers come after the user could already go back: they are not tracked. */
type TrackedOutcome = "unsupported" | "dismissed";

type EarlyOutcome = Extract<VerifyAddressOutcome, "unsupported" | "failed">;

const OUTCOME_EVENT: Record<TrackedOutcome, string> = {
  unsupported: "receive_verification_unsupported",
  dismissed: "receive_verification_dismiss",
};

const RESULT_OUTCOME: Record<VerifyAddressIntentResult["type"], ResultOutcome> = {
  verified: "verified",
  refused: "cancelled",
  mismatch: "mismatch",
  unsupported: "unsupported",
};

export type UseVerifyAddressSessionParams = Readonly<{
  assetId: CryptoOrTokenCurrencyId;
  /** The entry point the user came from. */
  source?: string;
  /** Absent until the asset and network are known. */
  tracking: VerifyAddressTracking | undefined;
  onExit: (outcome: VerifyAddressOutcome) => void;
}>;

export type VerifyAddressSession = Readonly<{
  /** Ends the verification before the device: `unsupported` sends its event, `failed` none. */
  exitEarly: (outcome: EarlyOutcome, tracking?: VerifyAddressTracking, error?: unknown) => void;
  /** Each device request of the job, retries included: forgets the refusal and the job error. */
  onAttemptStart: () => void;
  /** The device shows the address: leaving now goes back to it, whatever the device answers. */
  onAddressDisplayed: () => void;
  onResult: (result: VerifyAddressIntentResult) => void;
  onJobError: (error: unknown) => void;
  /** The executor's `onUserCancel`, with the error screen the user closed, if any. */
  onUserCancel: (failure?: VerifyAddressDeviceFlowFailure | null) => void;
}>;

/** Tracks a receive address verification and reports how it ended, once. */
export function useVerifyAddressSession({
  assetId,
  source,
  tracking,
  onExit,
}: UseVerifyAddressSessionParams): VerifyAddressSession {
  const operation = useOperation(RECEIVE_VERIFY_ADDRESS_OPERATION);
  const lastErrorRef = useRef<unknown>(undefined);
  const resultOutcomeRef = useRef<ResultOutcome | undefined>(undefined);
  const jobFailedRef = useRef(false);
  const addressDisplayedRef = useRef(false);
  const exitedRef = useRef(false);
  const onExitRef = useRef(onExit);
  const trackingRef = useRef(tracking);

  const networkId = tracking?.network;
  useEffect(() => {
    if (exitedRef.current) return;
    operation.start({ currency_id: assetId, source });
    if (networkId) operation.annotate({ network_id: networkId });
  });

  useEffect(() => {
    onExitRef.current = onExit;
    trackingRef.current = tracking;
  }, [onExit, tracking]);

  const isPrepared = tracking !== undefined;
  useEffect(() => {
    if (!isPrepared || !trackingRef.current) return;
    void trackPage({
      category: RECEIVE_PAGES.verifyAddress,
      props: receiveEventProps(RECEIVE_PAGES.verifyAddress, trackingRef.current),
    });
  }, [isPrepared]);

  const trackOutcome = useCallback(
    (outcome: TrackedOutcome, outcomeTracking = trackingRef.current) => {
      if (!outcomeTracking) return;
      void track(
        OUTCOME_EVENT[outcome],
        receiveEventProps(RECEIVE_PAGES.verifyAddress, outcomeTracking),
      );
    },
    [],
  );

  const exit = useCallback(
    (outcome: VerifyAddressOutcome) => {
      if (exitedRef.current) return;
      exitedRef.current = true;
      endOperation(operation, toVerifyAddressOperationStatus(outcome, lastErrorRef.current));
      onExitRef.current(outcome);
    },
    [operation],
  );

  const exitEarly = useCallback(
    (outcome: EarlyOutcome, earlyTracking?: VerifyAddressTracking, error?: unknown) => {
      if (exitedRef.current) return;
      if (outcome === "unsupported") trackOutcome(outcome, earlyTracking);
      if (earlyTracking) operation.annotate({ network_id: earlyTracking.network });
      lastErrorRef.current = error;
      exit(outcome);
    },
    [exit, trackOutcome, operation],
  );

  const onResult = useCallback(
    (result: VerifyAddressIntentResult) => {
      const previousOutcome = resultOutcomeRef.current;
      if (exitedRef.current || (previousOutcome && previousOutcome !== "cancelled")) return;
      const outcome = RESULT_OUTCOME[result.type];
      resultOutcomeRef.current = outcome;
      if (outcome === "unsupported") trackOutcome(outcome);
      if (outcome === "verified" && trackingRef.current) {
        void track(
          "addressverification_completed",
          receiveEventProps(RECEIVE_PAGES.verifyAddress, trackingRef.current),
        );
      }
    },
    [trackOutcome],
  );

  const onAttemptStart = useCallback(() => {
    if (resultOutcomeRef.current === "cancelled") resultOutcomeRef.current = undefined;
    jobFailedRef.current = false;
    lastErrorRef.current = undefined;
    addressDisplayedRef.current = false;
  }, []);

  const onAddressDisplayed = useCallback(() => {
    addressDisplayedRef.current = true;
  }, []);

  const onJobError = useCallback((error: unknown) => {
    jobFailedRef.current = true;
    lastErrorRef.current = error;
  }, []);

  const outcomeOnLeave = useCallback(
    (failure: VerifyAddressDeviceFlowFailure | null | undefined): VerifyAddressOutcome => {
      const resultOutcome = resultOutcomeRef.current;
      if (resultOutcome === "mismatch" || resultOutcome === "unsupported") return resultOutcome;
      if (resultOutcome === "verified") return resultOutcome;
      if (failure?.countsAsFailure || jobFailedRef.current) return "failed";
      if (addressDisplayedRef.current) return "displayed";
      if (resultOutcome) return resultOutcome;
      trackOutcome("dismissed");
      return "dismissed";
    },
    [trackOutcome],
  );

  const onUserCancel = useCallback(
    (failure?: VerifyAddressDeviceFlowFailure | null) => {
      if (exitedRef.current) return;
      if (failure?.countsAsFailure) lastErrorRef.current ??= { name: failure.failureType };
      exit(outcomeOnLeave(failure));
    },
    [exit, outcomeOnLeave],
  );

  return useMemo(
    () => ({ exitEarly, onAttemptStart, onAddressDisplayed, onResult, onJobError, onUserCancel }),
    [exitEarly, onAttemptStart, onAddressDisplayed, onResult, onJobError, onUserCancel],
  );
}
