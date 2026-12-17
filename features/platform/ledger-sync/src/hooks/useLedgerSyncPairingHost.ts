import { useCallback, useEffect, useRef, useState } from "react";
import { selectIsKeyRingMember } from "@domain/entity-key-ring";
import {
  hasKeyRingMemberKey,
  isSameKeyRingMember,
  selectKeyRingSession,
} from "@features/platform-key-ring";
import type { LedgerSyncPairingHost, LedgerSyncPairingHostOptions } from "../types";
import { errorOf, ledgerSyncApi } from "../internals/api";
import {
  createPairingHostContext,
  onPairingFailed,
  onPairingSucceeded,
  type PairingHostLatest,
} from "../internals/pairingHost";
import { startLedgerSyncOperation, type LedgerSyncOperation } from "../internals/operation";
import {
  useLedgerSyncDispatch,
  useLedgerSyncSelector,
  useLedgerSyncStore,
} from "../internals/store";

/**
 * Hosts a QR code pairing: shows a QR code another instance scans, then the digits it must type,
 * and stores the key tree once it joined. A channel that closed after 30 seconds or more shows a
 * new QR code; every other failure goes to `onFailure`. The app starts it with `start` and maps
 * its steps in the callbacks.
 *
 * A pairing outlives renders: when it ends, `onPairingSucceeded` and `onPairingFailed` read the
 * options, the membership and the `start` of the latest render, not those it started with. It also
 * belongs to the member and the key tree it started on: once Ledger Sync was reset, or another key
 * tree was stored, its result is dropped, success or failure: the QR code is cleared and only
 * `onDropped` runs. An older pairing of this hook that ends after a newer one started does so
 * silently: the newer one keeps the QR code and the screen.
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
 *   onDropped: () => setCurrentStep(Steps.Activation),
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
  const store = useLedgerSyncStore();
  const session = useLedgerSyncSelector(selectKeyRingSession);
  const memberKeySession = useLedgerSyncSelector(selectKeyRingSession, isSameKeyRingMember);
  const isMember = useLedgerSyncSelector(selectIsKeyRingMember);
  const [url, setUrl] = useState<string | null>(null);
  const [acceptMembershipRequest, pairing] =
    ledgerSyncApi.endpoints.acceptLedgerSyncMembershipRequest.useMutation();
  // The latest pairing of this hook: an older one that ends late must not end the newer one.
  // Set in `start` itself: a pairing that ends before the next render is still the latest one.
  const latestOperation = useRef<LedgerSyncOperation | null>(null);
  const latest = useRef<PairingHostLatest>({
    options,
    isMember,
    start: () => {},
    latestOperation: null,
    resetPairing: pairing.reset,
  });

  const startSession = startBinding === "session" ? session : memberKeySession;
  const start = useCallback(() => {
    if (!hasKeyRingMemberKey(startSession)) return;
    const { options: current } = latest.current;
    const context = createPairingHostContext(
      store,
      dispatch,
      setUrl,
      // Read when the pairing ends: the `reset` of RTK Query changes with every request.
      () => latest.current.resetPairing(),
      latest,
    );
    // The key ring the pairing belongs to: its result is dropped once it changed.
    const operation = startLedgerSyncOperation(
      store.getState(),
      startBinding === "session" ? startSession : undefined,
    );

    latestOperation.current = operation;
    latest.current = { ...latest.current, latestOperation: operation };

    void acceptMembershipRequest({
      client: current.client,
      getStartSession: () => (startBinding === "session" ? startSession : undefined),
      getPairingOptions: () => ({
        memberName: current.memberName,
        onDisplayQRCode: setUrl,
        onDisplayDigits: current.onDisplayDigits,
      }),
    }).then(result => {
      if ("data" in result) onPairingSucceeded(context, operation, result.data ?? null);
      else {
        const error = errorOf(result.error) ?? new Error("The pairing failed");
        onPairingFailed(context, operation, error);
      }
    });
  }, [store, dispatch, acceptMembershipRequest, startSession, startBinding]);

  useEffect(() => {
    latest.current = {
      options,
      isMember,
      start,
      latestOperation: latestOperation.current,
      resetPairing: pairing.reset,
    };
  });

  return { url, error: errorOf(pairing.error), isLoading: pairing.isLoading, start };
}
