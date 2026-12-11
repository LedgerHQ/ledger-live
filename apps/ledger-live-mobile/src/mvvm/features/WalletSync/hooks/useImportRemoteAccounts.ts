import { useEffect, useState } from "react";
import {
  accountsSlice,
  remoteAccountsRemoved,
  type AccountEntry,
  type AccountUUID,
} from "@domain/entity-account";
import { importRemoteAccount, migrateLegacyEntry } from "@ledgerhq/live-common/walletSync/accounts";
import { createImportBackoff } from "@features/platform-wallet-sync";
import { accountSyncContextOf } from "@domain/entity-account/cloud-sync";
import { useDispatch, useSelector, useStore } from "~/context/hooks";
import { addOneAccount } from "~/actions/accounts";
import { bridgeCache } from "~/bridge/cache";
import { blacklistedTokenIdsSelector } from "~/reducers/settings";
import { latestDistantStateSelector } from "~/reducers/wallet";
import type { State } from "~/reducers/types";

const MAX_CONCURRENT_IMPORTS = 3;
const RETRY_CHECK_INTERVAL = 30 * 1000;

const { selectAccountEntries, selectAccountEntry } = accountsSlice.getSelectors(
  (state: State) => state.accountEntries,
);

type Store = { getState: () => State; dispatch: ReturnType<typeof useDispatch> };

/** Starts the imports that are due: a remote-only account becomes a legacy account after a first sync. */
function createRemoteAccountsImporter({ getState, dispatch }: Store) {
  const backoff = createImportBackoff();
  const inFlight = new Set<AccountUUID>();
  let enabled = false;

  const importDue = (entries: AccountEntry[] = selectAccountEntries(getState())) => {
    if (!enabled) return;
    const due = entries.filter(
      ({ accountUUID, legacyId, descriptor }) =>
        !legacyId &&
        descriptor.purpose === "account" &&
        !inFlight.has(accountUUID) &&
        backoff.isDue(accountUUID),
    );
    for (const { accountUUID, descriptor } of due.slice(
      0,
      MAX_CONCURRENT_IMPORTS - inFlight.size,
    )) {
      inFlight.add(accountUUID);
      const distant = latestDistantStateSelector(getState())?.accounts;
      const context = accountSyncContextOf(distant, accountUUID, { migrateLegacyEntry });
      importRemoteAccount(
        descriptor,
        { bridgeCache, blacklistedTokenIds: blacklistedTokenIdsSelector(getState()) },
        context,
      )
        .then(account => {
          backoff.succeeded(accountUUID);
          if (!enabled) return;
          // Another instance removed the account, or the user added it, during the sync.
          const entry = selectAccountEntry(getState(), accountUUID);
          if (!entry || entry.legacyId) return;
          dispatch(addOneAccount(account));
          dispatch(remoteAccountsRemoved([accountUUID]));
        })
        .catch(error => {
          backoff.failed(accountUUID);
          console.warn("Ledger Sync could not import a remote account", error);
        })
        .finally(() => {
          inFlight.delete(accountUUID);
          importDue();
        });
    }
  };
  return {
    importDue,
    setEnabled(next: boolean) {
      enabled = next;
    },
  };
}

/** Imports the accounts another instance added, while Ledger Sync runs. */
export function useImportRemoteAccounts(enabled: boolean): void {
  const store = useStore();
  const dispatch = useDispatch();
  const entries = useSelector(selectAccountEntries);
  const [importer] = useState(() =>
    createRemoteAccountsImporter({ getState: () => store.getState(), dispatch }),
  );

  useEffect(() => {
    if (!enabled) return;
    importer.setEnabled(true);
    const interval = setInterval(() => importer.importDue(), RETRY_CHECK_INTERVAL);
    return () => {
      importer.setEnabled(false);
      clearInterval(interval);
    };
  }, [enabled, importer]);

  useEffect(() => {
    if (enabled) importer.importDue(entries);
  }, [enabled, entries, importer]);
}
