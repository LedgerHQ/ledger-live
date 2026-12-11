import { useEffect, useRef, useState } from "react";
import { accountsSlice, remoteAccountsRemoved, type AccountUUID } from "@domain/entity-account";
import { addAccountsAction } from "@ledgerhq/live-common/account/addAccounts";
import { importRemoteAccount, migrateLegacyEntry } from "@ledgerhq/live-common/walletSync/accounts";
import { createImportBackoff } from "@features/platform-wallet-sync";
import { accountSyncContextOf } from "@domain/entity-account/cloud-sync";
import { useDispatch, useSelector, useStore } from "LLD/hooks/redux";
import { cache as bridgeCache } from "~/renderer/bridge/cache";
import type { State } from "~/renderer/reducers";
import { accountsSelector } from "~/renderer/reducers/accounts";
import { latestDistantStateSelector } from "~/renderer/reducers/wallet";
import { blacklistedTokenIdsSelector } from "~/renderer/reducers/settings";

const MAX_CONCURRENT_IMPORTS = 3;
const BACKOFF_CHECK_INTERVAL = 30 * 1000;

const { selectAccountEntries, selectAccountEntry } = accountsSlice.getSelectors(
  (state: State) => state.accountEntries,
);

/** Turns the remote-only accounts Ledger Sync brought into legacy accounts, retrying the failed ones with a backoff. */
export function useImportRemoteAccounts(enabled: boolean): void {
  const dispatch = useDispatch();
  const store = useStore();
  const entries = useSelector(selectAccountEntries);
  const blacklistedTokenIds = useSelector(blacklistedTokenIdsSelector);
  const [backoff] = useState(createImportBackoff);
  const inFlight = useRef(new Set<AccountUUID>());
  const active = useRef(false);

  useEffect(() => {
    active.current = enabled;
    return () => {
      active.current = false;
    };
  }, [enabled]);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const interval = setInterval(() => setTick(t => t + 1), BACKOFF_CHECK_INTERVAL);
    return () => clearInterval(interval);
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const due = entries.filter(
      ({ accountUUID, legacyId, descriptor }) =>
        !legacyId &&
        descriptor.purpose === "account" &&
        !inFlight.current.has(accountUUID) &&
        backoff.isDue(accountUUID),
    );
    for (const { accountUUID, descriptor } of due.slice(
      0,
      MAX_CONCURRENT_IMPORTS - inFlight.current.size,
    )) {
      inFlight.current.add(accountUUID);
      const distant = latestDistantStateSelector(store.getState())?.accounts;
      const context = accountSyncContextOf(distant, accountUUID, { migrateLegacyEntry });
      importRemoteAccount(descriptor, { bridgeCache, blacklistedTokenIds }, context)
        .then(account => {
          backoff.succeeded(accountUUID);
          if (!active.current) return;
          const state = store.getState();
          const entry = selectAccountEntry(state, accountUUID);
          if (!entry || entry.legacyId) return;
          const existingAccounts = accountsSelector(state);
          if (!existingAccounts.some(({ id }) => id === account.id)) {
            dispatch(
              addAccountsAction({
                existingAccounts,
                scannedAccounts: [account],
                selectedIds: [account.id],
                renamings: {},
              }),
            );
          }
          dispatch(remoteAccountsRemoved([accountUUID]));
        })
        .catch(error => {
          backoff.failed(accountUUID);
          console.warn(`Ledger Sync could not import account ${accountUUID}`, error);
        })
        .finally(() => {
          inFlight.current.delete(accountUUID);
          setTick(t => t + 1);
        });
    }
  }, [enabled, entries, tick, backoff, blacklistedTokenIds, dispatch, store]);
}
