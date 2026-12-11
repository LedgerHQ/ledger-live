import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStore, useSelector, useDispatch } from "~/context/hooks";
import noop from "lodash/noop";
import { CloudSyncSDK } from "@shared/cloud-sync";
import type { CloudSyncModuleQuarantined, DistantDocument } from "@shared/cloud-sync-module";
import {
  createWalletsync,
  liveSlug,
  makeSaveNewUpdate,
  makeLocalIncrementalUpdate,
  type Walletsync,
  type WalletSyncLocalState,
} from "@features/platform-wallet-sync";
import { createWalletSyncWatchLoop } from "@features/platform-wallet-sync/legacy";
import { bulkSetAccountNames } from "@domain/entity-account-name";
import { selectContacts, setContacts } from "@domain/entity-contact";
import { updateRecentAddresses } from "@domain/entity-recent-addresses";
import {
  legacyAccountContexts,
  migrateLegacyEntry,
} from "@ledgerhq/live-common/walletSync/accounts";
import { accountsSlice, remoteAccountsSynced } from "@domain/entity-account";
import {
  memberCredentialsSelector,
  resetTrustchainStore,
  trustchainSelector,
} from "@ledgerhq/ledger-key-ring-protocol/store";
import { walletSyncUpdate } from "@domain/entity-wallet-sync";
import { useTrustchainSdk } from "./useTrustchainSdk";
import { useOnTrustchainRefreshNeeded } from "./useOnTrustchainRefreshNeeded";
import { Dispatch } from "redux";
import {
  walletSelector,
  latestDistantStateSelector,
  latestDistantVersionSelector,
} from "~/reducers/wallet";
import { State } from "~/reducers/types";
import { accountsSelector } from "~/reducers/accounts";
import { replaceAccounts } from "~/actions/accounts";
import { useFeature } from "@features/platform-feature-flags";
import getWalletSyncEnvironmentParams from "@ledgerhq/live-common/walletSync/getEnvironmentParams";
import logger from "~/logger";
import { useImportRemoteAccounts } from "./useImportRemoteAccounts";

type DistantState = DistantDocument;
type LocalState = WalletSyncLocalState;

function onModuleError(_moduleKey: string, error: CloudSyncModuleQuarantined) {
  logger.critical(error);
}

const { selectAccountEntries } = accountsSlice.getSelectors((state: State) => state.accountEntries);

function useWalletsync(): Walletsync {
  return useMemo(() => createWalletsync({ migrateLegacyEntry }, { onModuleError }), []);
}

function latestWalletStateSelector(s: State): { data: DistantState | null; version: number } {
  const ws = walletSelector(s).walletSync.walletSyncState;
  return {
    data: ws.data,
    version: ws.version,
  };
}

function localStateSelector(state: State) {
  const entries = selectAccountEntries(state);
  const mirroredLegacyIds = new Set<string>(entries.flatMap(e => (e.legacyId ? [e.legacyId] : [])));
  return {
    accounts: {
      entries,
      complete: accountsSelector(state).every(account => mirroredLegacyIds.has(account.id)),
      contexts: legacyAccountContexts(accountsSelector(state), entries),
    },
    accountNames: state.wallet.accountNames,
    contacts: selectContacts(state),
    recentAddresses: state.wallet.recentAddresses,
  };
}

async function save(
  data: DistantState | null,
  version: number,
  newLocalState: LocalState | null,
  dispatch: Dispatch,
  getState: () => State,
) {
  dispatch(walletSyncUpdate({ data, version }));
  if (newLocalState) {
    const { entries } = newLocalState.accounts;
    const keptUUIDs = new Set(entries.map(e => e.accountUUID));
    const removedLegacyIds = new Set<string>(
      selectAccountEntries(getState()).flatMap(e =>
        e.legacyId && !keptUUIDs.has(e.accountUUID) ? [e.legacyId] : [],
      ),
    );
    dispatch(remoteAccountsSynced(entries.filter(e => !e.legacyId)));
    dispatch(bulkSetAccountNames(newLocalState.accountNames));
    dispatch(setContacts(newLocalState.contacts));
    dispatch(updateRecentAddresses(newLocalState.recentAddresses));
    const accounts = accountsSelector(getState());
    // An account the accounts slice cannot mirror has no entry, so it is never removed here.
    const keptAccounts = accounts.filter(account => !removedLegacyIds.has(account.id));
    // IMPORTANT: keep this one last, it's doing the DB:* trigger to save the data
    if (keptAccounts.length !== accounts.length) dispatch(replaceAccounts(keptAccounts));
  }
}

export function useCloudSyncSDK(): CloudSyncSDK<DistantState> {
  const featureWalletSync = useFeature("llmWalletSync");
  const { cloudSyncApiBaseUrl } = getWalletSyncEnvironmentParams(
    featureWalletSync?.params?.environment,
  );
  const walletsync = useWalletsync();
  const getState = useGetState();
  const getCurrentVersion = useCallback(() => latestDistantVersionSelector(getState()), [getState]);
  const saveUpdate = useSaveUpdate();

  const saveNewUpdate = useMemo(
    () =>
      makeSaveNewUpdate({
        walletsync,
        getState,
        latestDistantStateSelector,
        latestDistantVersionSelector,
        localStateSelector,
        saveUpdate,
      }),
    [walletsync, getState, saveUpdate],
  );

  const cloudSyncSDK = useMemo(
    () =>
      new CloudSyncSDK({
        apiBaseUrl: cloudSyncApiBaseUrl,
        slug: liveSlug,
        getCurrentVersion,
        saveNewUpdate,
      }),
    [cloudSyncApiBaseUrl, getCurrentVersion, saveNewUpdate],
  );

  return cloudSyncSDK;
}

export type WalletSyncUserState = {
  visualPending: boolean;
  walletSyncError: Error | null;
  onUserRefresh: () => void;
};

export function useWatchWalletSync(): WalletSyncUserState {
  const featureWalletSync = useFeature("llmWalletSync");
  const saveUpdate = useSaveUpdate();
  const getState = useGetState();
  const dispatch = useDispatch();
  const walletsync = useWalletsync();
  const memberCredentials = useSelector(memberCredentialsSelector);
  const trustchain = useSelector(trustchainSelector);
  const trustchainSdk = useTrustchainSdk();
  const walletSyncSdk = useCloudSyncSDK();
  const onTrustchainRefreshNeeded = useOnTrustchainRefreshNeeded(trustchainSdk, memberCredentials);
  useImportRemoteAccounts(Boolean(featureWalletSync?.enabled && trustchain && memberCredentials));

  const [visualPending, setVisualPending] = useState(true);
  const [walletSyncError, setWalletSyncError] = useState<Error | null>(null);
  const onUserRefreshRef = useRef<() => void>(noop);
  const state = useMemo(
    () => ({
      visualPending,
      walletSyncError,
      onUserRefresh: onUserRefreshRef.current,
    }),
    [visualPending, walletSyncError],
  );

  const resetLedgerSync = useCallback(() => {
    dispatch(resetTrustchainStore());
    dispatch(remoteAccountsSynced([]));
    dispatch(walletSyncUpdate({ data: null, version: 0 }));
  }, [dispatch]);

  useEffect(() => {
    if (walletSyncError) {
      if (walletSyncError?.name === "TrustchainNotAllowed") resetLedgerSync();
      if (walletSyncError?.name === "TrustchainEjected") resetLedgerSync();
    }
  }, [dispatch, resetLedgerSync, walletSyncError]);

  // pull and push wallet sync loop
  useEffect(() => {
    const canNotRunWatchLoop = !featureWalletSync?.enabled || !trustchain || !memberCredentials;

    if (canNotRunWatchLoop) {
      onUserRefreshRef.current = noop;
      setVisualPending(false);
      setWalletSyncError(null);
      return;
    }

    const localIncrementUpdate = makeLocalIncrementalUpdate({
      walletsync,
      getState,
      latestWalletStateSelector,
      localStateSelector,
      saveUpdate,
    });

    const { unsubscribe, onUserRefreshIntent } = createWalletSyncWatchLoop({
      walletsync,
      walletSyncSdk,
      watchConfig: featureWalletSync?.params?.watchConfig,
      localIncrementUpdate,
      trustchainSdk,
      trustchain,
      memberCredentials,
      setVisualPending,
      getState,
      localStateSelector,
      latestDistantStateSelector,
      onError: e => setWalletSyncError(e && e instanceof Error ? e : new Error(String(e))),
      onStartPolling: () => setWalletSyncError(null),
      onTrustchainRefreshNeeded,
    });

    onUserRefreshRef.current = onUserRefreshIntent;

    return unsubscribe;
  }, [
    featureWalletSync,
    getState,
    trustchainSdk,
    walletsync,
    walletSyncSdk,
    trustchain,
    memberCredentials,
    onTrustchainRefreshNeeded,
    saveUpdate,
  ]);

  return state;
}

function useSaveUpdate() {
  const dispatch = useDispatch();
  const getState = useGetState();
  return useCallback(
    (data: DistantState | null, version: number, newLocalState: LocalState | null) =>
      save(data, version, newLocalState, dispatch, getState),
    [dispatch, getState],
  );
}

function useGetState() {
  const store = useStore();
  return useCallback(() => store.getState(), [store]);
}
