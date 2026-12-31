import type { AccountId } from "@ledgerhq/types-live";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { log } from "@ledgerhq/logs";
import type { SponsoredCoinApi } from "../../../bridge/generic-coin-framework/sponsored";
import {
  getRent,
  getRentHold,
  refreshRentHold,
  subscribeRents,
} from "../../../bridge/generic-coin-framework/sponsoredRents";

export const RENT_HOLD_REFRESH_INTERVAL_MS = 10_000;

export type PendingRentDelivery = Readonly<{
  /** A rent paid outside the active flow isn't settled, so renting again could pay twice. */
  rentArriving: boolean;
  /** When the energy of a rent this hook watched was seen landing, in ms since epoch. */
  deliveredAt: number | null;
}>;

/** Watches the rent a closed or reset Send left behind; only while `idle`, as an active flow polls for its own. */
export function usePendingRentDelivery({
  mainAccountId,
  seam,
  idle,
  releasePendingOperation,
}: Readonly<{
  mainAccountId: AccountId | null;
  seam: SponsoredCoinApi | null;
  idle: boolean;
  releasePendingOperation: (txId: string) => void;
}>): PendingRentDelivery {
  const held = useSyncExternalStore(
    subscribeRents,
    useCallback(
      () => (idle && mainAccountId ? getRentHold(mainAccountId) : null),
      [idle, mainAccountId],
    ),
  );
  const heldTxId = held?.rent.paymentTxId ?? null;

  const [watchedTxId, setWatchedTxId] = useState(heldTxId);
  if (heldTxId !== null && heldTxId !== watchedTxId) setWatchedTxId(heldTxId);
  const watched = useSyncExternalStore(
    subscribeRents,
    useCallback(() => (watchedTxId === null ? null : getRent(watchedTxId)), [watchedTxId]),
  );

  const releaseRef = useRef(releasePendingOperation);
  useEffect(() => {
    releaseRef.current = releasePendingOperation;
  }, [releasePendingOperation]);

  useEffect(() => {
    if (!seam || !mainAccountId || heldTxId === null) return;
    let ignore = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = async () => {
      // Read before the await: after an account change, the ref releases on the other account.
      const releaseOnThisAccount = releaseRef.current;
      try {
        await refreshRentHold(seam, mainAccountId, releaseOnThisAccount);
      } catch (error) {
        log("sponsored-send", "rent hold check failed", { error });
      }
      if (!ignore) timer = setTimeout(refresh, RENT_HOLD_REFRESH_INTERVAL_MS);
    };
    void refresh();
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [seam, mainAccountId, heldTxId]);

  return {
    rentArriving: held !== null,
    deliveredAt: watched?.mainAccountId === mainAccountId ? watched.deliveredAt : null,
  };
}
