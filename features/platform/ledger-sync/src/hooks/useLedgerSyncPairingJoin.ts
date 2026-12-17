import { useCallback, useEffect, useRef, useState } from "react";
import { selectIsKeyRingMember } from "@domain/entity-key-ring";
import type { KeyRingSession } from "@features/platform-key-ring";
import type {
  LedgerSyncPairingDropped,
  LedgerSyncPairingJoin,
  LedgerSyncPairingJoinOptions,
} from "../types";
import {
  createPairingJoinContext,
  onJoinFailed,
  onJoinSucceeded,
  onPairingCodeRequested,
  sendPairingDigits,
  type PairingJoinLatest,
} from "../internals/pairingJoin";
import { startLedgerSyncOperation, type LedgerSyncOperation } from "../internals/operation";
import {
  useLedgerSyncDispatch,
  useLedgerSyncSelector,
  useLedgerSyncStore,
} from "../internals/store";

/**
 * Joins the key tree of the instance whose QR code was scanned: asks for the digits it shows,
 * then stores the key tree. A failure `onFailure` does not handle is thrown again.
 *
 * A pairing outlives renders: when it ends, `onJoinSucceeded` and `onJoinFailed` read the options
 * and the membership of the latest render, not those it started with. It also belongs to the
 * member and the key tree it started on: once Ledger Sync was reset, or another key tree was
 * stored, its result is dropped, success or failure: the digits state is cleared, only
 * `onDropped` runs and `start` resolves `{ type: "dropped" }`. An older pairing of this hook that
 * ends after a newer one started resolves dropped too, and touches nothing else.
 *
 * @example
 * ```ts
 * const { digitsCount, start, sendDigits } = useLedgerSyncPairingJoin({
 *   client,
 *   memberName,
 *   getActivatedEventProperties,
 *   onJoined,
 *   onFailure,
 *   onDropped,
 * });
 * if (hasMemberKey) start(scannedUrl, session);
 * ```
 */
export function useLedgerSyncPairingJoin(
  options: LedgerSyncPairingJoinOptions,
): LedgerSyncPairingJoin {
  const dispatch = useLedgerSyncDispatch();
  const store = useLedgerSyncStore();
  const isMember = useLedgerSyncSelector(selectIsKeyRingMember);
  const [digitsCount, setDigitsCount] = useState<number | null>(null);
  const [input, setInput] = useState<string | null>(null);
  const submitDigits = useRef<((digits: string) => void) | null>(null);
  // The latest pairing of this hook: an older one that ends late must not end the newer one.
  // Set in `start` itself: a pairing that ends before the next render is still the latest one.
  const latestOperation = useRef<LedgerSyncOperation | null>(null);
  const latest = useRef<PairingJoinLatest>({ options, isMember, latestOperation: null });
  const contextOfPairing = useCallback(
    () => createPairingJoinContext(store, dispatch, setDigitsCount, setInput, submitDigits, latest),
    [store, dispatch],
  );

  useEffect(() => {
    latest.current = { options, isMember, latestOperation: latestOperation.current };
  });

  const start = useCallback(
    async (
      scannedUrl: string,
      session: KeyRingSession,
    ): Promise<true | LedgerSyncPairingDropped | undefined> => {
      const { client, memberName } = latest.current.options;
      const context = contextOfPairing();
      // The key ring the pairing belongs to: its result is dropped once it changed.
      const operation = startLedgerSyncOperation(store.getState(), session);
      latestOperation.current = operation;
      latest.current = { ...latest.current, latestOperation: operation };
      try {
        const tree = await client.requestMembership(session, {
          memberName,
          scannedUrl,
          onRequestPairingCode: (config, submit) => onPairingCodeRequested(context, config, submit),
        });
        return onJoinSucceeded(context, operation, tree);
      } catch (e) {
        return onJoinFailed(context, operation, e);
      }
    },
    [store, contextOfPairing],
  );

  const sendDigits = useCallback(
    (digits: string) => {
      sendPairingDigits(contextOfPairing(), digits);
      return true;
    },
    [contextOfPairing],
  );

  return { digitsCount, input, setInput, start, sendDigits };
}
