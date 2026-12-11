import { useCallback, useEffect, useRef, useState } from "react";
import { selectIsKeyRingMember } from "@domain/entity-key-ring";
import {
  classifyKeyRingError,
  commitKeyRingTree,
  hasKeyRingMemberKey,
  isSameKeyRingMember,
  KeyRingPairingClosedError,
  selectKeyRingSession,
  type KeyRingTreeUpdate,
} from "@features/platform-key-ring";
import { trackLedgerSyncActivated } from "../analytics";
import type { LedgerSyncPairingHost, LedgerSyncPairingHostOptions } from "../types";
import { errorOf, invalidateLedgerSyncMembers, ledgerSyncApi } from "../internals/api";
import { useLedgerSyncDispatch, useLedgerSyncSelector } from "../internals/store";

/**
 * Hosts a QR code pairing: shows a QR code another instance scans, then the digits it must type,
 * and stores the key tree once it joined. A channel that closed after 30 seconds or more shows a
 * new QR code; every other failure goes to `onFailure`. The app starts it with `start` and maps
 * its steps in the callbacks.
 *
 * @example
 * ```ts
 * const { url, error, isLoading, start } = useLedgerSyncPairingHost({
 *   client,
 *   memberName,
 *   startBinding: "member-key",
 *   notifyPaired: "after-members-refresh",
 *   onDisplayDigits: digits => setPinCode(digits),
 *   onPaired: () => navigation.navigate(ScreenName.WalletSyncLoading, { created: false }),
 *   onDigitsCleared: () => setPinCode(null),
 *   getActivatedEventProperties: () => ({ flow: trackingFlow }),
 *   onFailure: ({ category }) => {
 *     if (category === "no-tree-for-seed") setCurrentStep(Steps.UnbackedError);
 *   },
 * });
 * ```
 */
export function useLedgerSyncPairingHost(
  options: LedgerSyncPairingHostOptions,
): LedgerSyncPairingHost {
  const { startBinding } = options;
  const dispatch = useLedgerSyncDispatch();
  const session = useLedgerSyncSelector(selectKeyRingSession);
  const memberKeySession = useLedgerSyncSelector(selectKeyRingSession, isSameKeyRingMember);
  const isMember = useLedgerSyncSelector(selectIsKeyRingMember);
  const [url, setUrl] = useState<string | null>(null);
  const [acceptMembershipRequest, pairing] =
    ledgerSyncApi.endpoints.acceptLedgerSyncMembershipRequest.useMutation();

  // A pairing outlives renders: it starts and ends with the options and the store of the latest.
  const latest = useRef({ options, isMember, start: () => {} });

  const startSession = startBinding === "session" ? session : memberKeySession;
  const start = useCallback(() => {
    if (!hasKeyRingMemberKey(startSession)) return;
    const { options: current } = latest.current;

    function onPairingSucceeded(tree: KeyRingTreeUpdate | null) {
      const { options: settled, isMember: wasMember } = latest.current;
      if (tree) {
        dispatch(commitKeyRingTree(tree));
        if (!wasMember) trackLedgerSyncActivated(settled.getActivatedEventProperties());
      }
      if (settled.notifyPaired === "before-members-refresh") settled.onPaired();
      dispatch(invalidateLedgerSyncMembers());
      if (settled.notifyPaired === "after-members-refresh") settled.onPaired();
      setUrl(null);
      settled.onDigitsCleared();
    }

    // Not a retry: it always waits, even with a zero delay.
    function onPairingFailed(error: Error) {
      const { options: settled, start: restart } = latest.current;
      const category = classifyKeyRingError(error);
      if (category === "pairing-closed") {
        const elapsedMs = error instanceof KeyRingPairingClosedError ? error.elapsedMs : undefined;
        if (elapsedMs !== undefined && elapsedMs >= MIN_TIME_TO_REFRESH) restart();
        return;
      }
      settled.onFailure({ category, error, restart });
    }

    void acceptMembershipRequest({
      client: current.client,
      getStartSession: () => (startBinding === "session" ? startSession : undefined),
      getPairingOptions: () => ({
        memberName: current.memberName,
        onDisplayQRCode: setUrl,
        onDisplayDigits: current.onDisplayDigits,
      }),
    }).then(result => {
      if ("data" in result) {
        onPairingSucceeded(result.data ?? null);
      } else {
        onPairingFailed(errorOf(result.error) ?? new Error("The pairing failed"));
      }
    });
  }, [dispatch, acceptMembershipRequest, startSession, startBinding]);

  useEffect(() => {
    latest.current = { options, isMember, start };
  });

  return { url, error: errorOf(pairing.error), isLoading: pairing.isLoading, start };
}

const MIN_TIME_TO_REFRESH = 30_000;
