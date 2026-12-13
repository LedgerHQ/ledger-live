import { useCallback, useEffect, useRef, useState } from "react";
import { selectIsKeyRingMember } from "@domain/entity-key-ring";
import type { KeyRingSession } from "@features/platform-key-ring";
import type { LedgerSyncPairingJoin, LedgerSyncPairingJoinOptions } from "../types";
import {
  createPairingJoinContext,
  onJoinFailed,
  onJoinSucceeded,
  onPairingCodeRequested,
  sendPairingDigits,
  type PairingJoinLatest,
} from "../internals/pairingJoin";
import { useLedgerSyncDispatch, useLedgerSyncSelector } from "../internals/store";

/**
 * Joins the key tree of the instance whose QR code was scanned: asks for the digits it shows,
 * then stores the key tree. A failure `onFailure` does not handle is thrown again; it gets the
 * `ledgerSyncPairingOutcome` of the failure.
 *
 * A pairing outlives renders: when it ends, `onJoinSucceeded` and `onJoinFailed` read the options
 * and the membership of the latest render, not those it started with.
 *
 * @example
 * ```ts
 * const { digitsCount, start, sendDigits } = useLedgerSyncPairingJoin({
 *   client,
 *   memberName,
 *   getActivatedEventProperties,
 *   onJoined,
 *   onFailure,
 * });
 * if (hasMemberKey) start(scannedUrl, session);
 * ```
 */
export function useLedgerSyncPairingJoin(
  options: LedgerSyncPairingJoinOptions,
): LedgerSyncPairingJoin {
  const dispatch = useLedgerSyncDispatch();
  const isMember = useLedgerSyncSelector(selectIsKeyRingMember);
  const [digitsCount, setDigitsCount] = useState<number | null>(null);
  const [input, setInput] = useState<string | null>(null);
  const submitDigits = useRef<((digits: string) => void) | null>(null);
  const latest = useRef<PairingJoinLatest>({ options, isMember });
  const contextOfPairing = useCallback(
    () => createPairingJoinContext(dispatch, setDigitsCount, setInput, submitDigits, latest),
    [dispatch],
  );

  useEffect(() => {
    latest.current = { options, isMember };
  });

  const start = useCallback(
    async (scannedUrl: string, session: KeyRingSession): Promise<true | undefined> => {
      const { client, memberName } = latest.current.options;
      const context = contextOfPairing();
      try {
        const tree = await client.requestMembership(session, {
          memberName,
          scannedUrl,
          onRequestPairingCode: (config, submit) => onPairingCodeRequested(context, config, submit),
        });
        onJoinSucceeded(context, tree);
        return true;
      } catch (e) {
        return onJoinFailed(context, e);
      }
    },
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
