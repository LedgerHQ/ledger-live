import { useCallback, useEffect, useRef, useState } from "react";
import { selectIsKeyRingMember } from "@domain/entity-key-ring";
import type { KeyRingSession } from "@features/platform-key-ring";
import type { LedgerSyncPairingJoin, LedgerSyncPairingJoinOptions } from "../types";
import {
  createPairingJoinContext,
  sendPairingDigits,
  startJoinPairing,
  type PairingJoinLatest,
} from "../internals/pairingJoin";
import {
  useLedgerSyncDispatch,
  useLedgerSyncSelector,
  useLedgerSyncStore,
} from "../internals/store";

/**
 * Joins the key tree of the instance whose QR code was scanned: asks for the digits it shows,
 * then stores the key tree. `start` resolves `{ type: "joined" }` once `onJoined` ran, and
 * `{ type: "failed" }` once `onFailure` handled the failure; one it does not handle is thrown.
 *
 * The hook only wires: the steps are those of `internals/pairingJoin`, tested apart. A pairing
 * outlives renders: when it ends, `onJoinSucceeded` and `onJoinFailed` read the options
 * and the membership of the latest render, not those it started with. It also belongs to the
 * member and the key tree it started on: once Ledger Sync was reset, or another key tree was
 * stored, its result is dropped, success or failure: the digits state is cleared, only
 * `onDropped` runs and `start` resolves `{ type: "dropped" }`. A newer `start` clears what an older
 * pairing of this hook showed; that older pairing then resolves `{ type: "superseded" }` and
 * touches nothing, with no callback.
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
  // What a pairing reads when it ends, its latest pairing included, set by `start` itself.
  const latest = useRef<PairingJoinLatest>({ options, isMember, latestOperation: null });
  const contextOfPairing = useCallback(
    () => createPairingJoinContext(store, dispatch, setDigitsCount, setInput, submitDigits, latest),
    [store, dispatch],
  );

  useEffect(() => {
    latest.current = { ...latest.current, options, isMember };
  });

  const start = useCallback(
    (scannedUrl: string, session: KeyRingSession) =>
      startJoinPairing(contextOfPairing(), scannedUrl, session),
    [contextOfPairing],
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
