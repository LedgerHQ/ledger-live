import { parseAnyAccountId, safeParseAnyAccountId } from "@domain/entity-account";
import React, { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Observable, concat, defer, find, from, ignoreElements, mergeMap, tap } from "rxjs";
import { Button } from "@ledgerhq/lumen-ui-react";
import { MemberCredentials, Trustchain } from "@ledgerhq/ledger-key-ring-protocol/types";
import { useTrustchainSDK } from "../context";
import { CloudSyncSDK } from "@shared/cloud-sync";
import { type WSState } from "@domain/entity-wallet-sync";
import { type WalletState } from "./types";
import { liveSlug } from "./walletSync";
import {
  AccountIdSchema,
  type AccountEntry,
  type RemoteAccountEntry,
} from "@domain/entity-account";
import {
  createAccountsSyncModule,
  accountSyncContextOf,
  type AccountsSyncLocalState,
} from "@domain/entity-account/cloud-sync";
import { computeAccountUUID } from "@domain/entity-account/descriptor";
import { fromLegacyAccount } from "@ledgerhq/live-common/account/accountDescriptor";
import {
  importRemoteAccount,
  legacyAccountContexts,
  migrateLegacyEntry,
} from "@ledgerhq/live-common/walletSync/accounts";
import { createAggregator } from "@shared/cloud-sync-module";
import {
  createImportBackoff,
  makeSaveNewUpdate,
  makeLocalIncrementalUpdate,
} from "@features/platform-wallet-sync";
import { createWalletSyncWatchLoop } from "@features/platform-wallet-sync/legacy";
import {
  recentAddressesSyncModule,
  type RecentAddressesState,
} from "@domain/entity-recent-addresses";
import {
  accountNamesSyncModule,
  accountNameWithDefaultSelector,
} from "@domain/entity-account-name";
import { contactsSyncModule, type Contact } from "@domain/entity-contact";
import { getCurrencyBridge } from "@ledgerhq/live-common/bridge/index";
import { getAccountCurrency } from "@ledgerhq/ledger-wallet-framework/account/helpers";
import { Account, BridgeCacheSystem, ScanAccountEvent } from "@ledgerhq/types-live";
import { makeBridgeCacheSystem } from "@ledgerhq/live-common/bridge/cache";
import { getCryptoCurrencyById, listCryptoCurrencies } from "@domain/entity-currency-crypto";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import connectApp from "@ledgerhq/live-common/hw/connectApp";
import { formatCurrencyUnit } from "@ledgerhq/coin-module-framework/currencies/formatCurrencyUnit";
import { getCurrencyColor } from "@ledgerhq/live-common/currencies/index";
import { CryptoIcon } from "@ledgerhq/crypto-icons";
import { Loading } from "./Loading";
import { Tick } from "./Tick";
import { State } from "./types";
import { Actionable } from "./Actionable";
import { createContact, ContactsSync } from "./ContactsSync";
import getWalletSyncEnvironmentParams from "@ledgerhq/live-common/walletSync/getEnvironmentParams";

const latestWalletStateSelector = (s: State): WSState => s.walletState.walletSyncState;

const MAX_CONCURRENT_IMPORTS = 3;

function accountsLocalState(state: State): AccountsSyncLocalState {
  let complete = true;
  const legacyEntries = state.accounts.flatMap((account): AccountEntry[] => {
    try {
      const legacyId = AccountIdSchema.parse(account.id);
      const descriptor = fromLegacyAccount(account);
      return [{ accountUUID: computeAccountUUID(descriptor), descriptor, legacyId }];
    } catch {
      complete = false;
      return [];
    }
  });
  return {
    entries: [...legacyEntries, ...state.remoteAccounts],
    complete,
    contexts: legacyAccountContexts(state.accounts, legacyEntries),
  };
}

const legacyIdsOf = (local: AccountsSyncLocalState) =>
  new Set<string>(local.entries.flatMap(e => (e.legacyId ? [e.legacyId] : [])));

const accountsSyncModule = createAccountsSyncModule({ migrateLegacyEntry });

const localStateSelector = (state: State) => ({
  accounts: accountsLocalState(state),
  accountNames: state.walletState.accountNames,
  contacts: state.walletState.contacts,
  recentAddresses: state.walletState.recentAddresses,
});

const latestDistantStateSelector = (state: State) => state.walletState.walletSyncState.data;
const latestDistantVersionSelector = (state: State) => state.walletState.walletSyncState.version;

export default function AppAccountsSync({
  deviceId,
  trustchain,
  memberCredentials,
  state,
  setState,
  setTrustchain,
}: {
  deviceId: string;
  trustchain: Trustchain;
  memberCredentials: MemberCredentials;
  state: State;
  setState: (_: (_: State) => State) => void;
  setTrustchain: (_: Trustchain | null) => void;
}) {
  const trustchainSdk = useTrustchainSDK();

  const stateRef = useRef(state);
  const contactsRef = useRef(state.walletState.contacts);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  useEffect(() => {
    contactsRef.current = state.walletState.contacts;
  }, [state.walletState.contacts]);
  const getState = useCallback(() => stateRef.current, []);

  const getCurrentVersion = useCallback(
    () => stateRef.current.walletState.walletSyncState.version,
    [],
  );

  const bridgeCache = useMemo(() => {
    const localCache: Record<string, unknown> = {};
    const cache = makeBridgeCacheSystem({
      saveData(c, d) {
        localCache[c.id] = d;
        return Promise.resolve();
      },
      getData(c) {
        return Promise.resolve(localCache[c.id]);
      },
    });
    return cache;
  }, []);

  const walletsync = useMemo(
    () =>
      createAggregator(
        {
          accounts: accountsSyncModule,
          accountNames: accountNamesSyncModule,
          contacts: contactsSyncModule,
          recentAddresses: recentAddressesSyncModule,
        },
        // warn, not error: a quarantine is recoverable, and this devtool is where a corrupted
        // slice is most likely to be inspected, so it should stay visible in the console
        { onModuleError: (_key, error) => console.warn(error.message) },
      ),
    [],
  );

  type AggLocalState = {
    accounts: AccountsSyncLocalState;
    accountNames: Map<string, string>;
    contacts: Contact[];
    recentAddresses: RecentAddressesState;
  };

  const saveUpdate = useCallback(
    async (data: unknown, version: number, newLocalState: AggLocalState | null) => {
      const keptLegacyIds = newLocalState && legacyIdsOf(newLocalState.accounts);
      const removedLegacyIds = new Set(
        keptLegacyIds
          ? [...legacyIdsOf(accountsLocalState(stateRef.current))].filter(
              id => !keptLegacyIds.has(id),
            )
          : [],
      );
      setState(s => {
        let walletState = s.walletState;
        if (newLocalState) {
          const mergedAccountNames = new Map(walletState.accountNames);
          for (const [id, name] of newLocalState.accountNames) {
            const accountId = safeParseAnyAccountId(id);
            if (accountId) mergedAccountNames.set(accountId, name);
          }
          contactsRef.current = newLocalState.contacts;
          walletState = {
            ...walletState,
            accountNames: mergedAccountNames,
            contacts: newLocalState.contacts,
          };
        }
        walletState = {
          ...walletState,
          walletSyncState: { data: data as WSState["data"], version },
        };
        if (newLocalState) {
          return {
            accounts: s.accounts.filter(a => !removedLegacyIds.has(a.id)),
            remoteAccounts: newLocalState.accounts.entries.flatMap(
              ({ accountUUID, descriptor, legacyId }): RemoteAccountEntry[] =>
                legacyId ? [] : [{ accountUUID, descriptor }],
            ),
            walletState,
          };
        }
        return {
          ...s,
          walletState,
        };
      });
    },
    [setState],
  );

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

  const onTrustchainRefreshNeeded = useCallback(
    async (trustchain: Trustchain) => {
      try {
        const newTrustchain = await trustchainSdk.restoreTrustchain(trustchain, memberCredentials);
        setTrustchain(newTrustchain);
      } catch (e) {
        if ((e as { name?: string })?.name === "TrustchainEjected") {
          setTrustchain(null);
        }
      }
    },
    [trustchainSdk, setTrustchain, memberCredentials],
  );

  const walletSyncSdk = useMemo(
    () =>
      new CloudSyncSDK({
        apiBaseUrl: getWalletSyncEnvironmentParams("STAGING").cloudSyncApiBaseUrl,
        slug: liveSlug,
        getCurrentVersion,
        saveNewUpdate,
      }),
    [getCurrentVersion, saveNewUpdate],
  );

  const [visualPending, setVisualPending] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [timestamp, setTimestamp] = useState(0);
  const [onUserRefresh, setOnUserRefresh] = useState<() => void>(() => () => {});

  const [watchConfig, setWatchConfig] = useState({ notificationsEnabled: false });

  useEffect(() => {
    const localIncrementUpdate = makeLocalIncrementalUpdate({
      walletsync,
      getState,
      latestWalletStateSelector,
      localStateSelector,
      saveUpdate,
    });

    const { unsubscribe, onUserRefreshIntent } = createWalletSyncWatchLoop({
      walletsync,
      watchConfig,
      walletSyncSdk,
      localIncrementUpdate,
      trustchainSdk,
      trustchain,
      memberCredentials,
      setVisualPending,
      getState,
      localStateSelector,
      latestDistantStateSelector,
      onTrustchainRefreshNeeded,
      onError: e => setError(e && e instanceof Error ? e : new Error(String(e))),
      onStartPolling: () => {
        setError(null);
        setTimestamp(Date.now());
      },
    });
    setOnUserRefresh(() => onUserRefreshIntent);

    return unsubscribe;
  }, [
    walletsync,
    walletSyncSdk,
    trustchainSdk,
    trustchain,
    memberCredentials,
    onTrustchainRefreshNeeded,
    getState,
    saveUpdate,
    watchConfig,
  ]);

  const importBackoff = useMemo(() => createImportBackoff(), []);
  const importing = useRef(new Set<string>());
  const session = useRef(0);
  const sessionKey = `${trustchain.rootId}:${memberCredentials.pubkey}`;
  useEffect(
    () => () => {
      // Leaving this trustchain or identity: its queued accounts must not reach the next one.
      session.current += 1;
      importing.current.clear();
      setState(s => ({
        ...s,
        remoteAccounts: [],
        walletState: { ...s.walletState, walletSyncState: { data: null, version: 0 } },
      }));
    },
    [sessionKey, setState],
  );
  const [retryTick, setRetryTick] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setRetryTick(t => t + 1), 30_000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    for (const { accountUUID, descriptor } of state.remoteAccounts) {
      if (importing.current.size >= MAX_CONCURRENT_IMPORTS) break;
      if (importing.current.has(accountUUID) || !importBackoff.isDue(accountUUID)) continue;
      importing.current.add(accountUUID);
      const started = session.current;
      const distant = state.walletState.walletSyncState.data?.accounts;
      const context = accountSyncContextOf(distant, accountUUID, { migrateLegacyEntry });
      importRemoteAccount(descriptor, { bridgeCache, blacklistedTokenIds: [] }, context)
        .then(account => {
          importBackoff.succeeded(accountUUID);
          if (session.current !== started) return;
          setState(s => {
            // Another instance may have removed the account during the sync.
            if (!s.remoteAccounts.some(e => e.accountUUID === accountUUID)) return s;
            const remoteAccounts = s.remoteAccounts.filter(e => e.accountUUID !== accountUUID);
            // The user may have added it meanwhile, under another legacy id.
            const backed = accountsLocalState(s).entries.some(
              e => e.legacyId && e.accountUUID === accountUUID,
            );
            if (backed || s.accounts.some(a => a.id === account.id))
              return { ...s, remoteAccounts };
            return { ...s, accounts: [...s.accounts, account], remoteAccounts };
          });
        })
        .catch(e => {
          console.warn(e);
          importBackoff.failed(accountUUID);
        })
        .finally(() => {
          importing.current.delete(accountUUID);
          setRetryTick(t => t + 1);
        });
    }
  }, [
    state.remoteAccounts,
    state.walletState.walletSyncState.data,
    bridgeCache,
    importBackoff,
    setState,
    retryTick,
  ]);

  const setAccounts = useCallback(
    (fn: (_: Account[]) => Account[]) => {
      setState(s => ({ ...s, accounts: fn(s.accounts) }));
    },
    [setState],
  );

  const setAccountName = useCallback(
    (id: string, name: string) => {
      setState(s => {
        const accountNames = new Map(s.walletState.accountNames);
        if (!name) {
          accountNames.delete(parseAnyAccountId(id));
        } else {
          accountNames.set(parseAnyAccountId(id), name);
        }
        return { ...s, walletState: { ...s.walletState, accountNames } };
      });
    },
    [setState],
  );

  const handleCreateContact = useCallback(
    (draftName: string) => {
      const result = createContact(contactsRef.current, draftName);
      if (result.contact !== null) {
        const contacts = [...contactsRef.current, result.contact];
        contactsRef.current = contacts;
        setState(s => ({ ...s, walletState: { ...s.walletState, contacts } }));
      }
      return result;
    },
    [setState],
  );

  return (
    <div className="flex flex-col gap-8">
      {error ? (
        <div className="p-10 text-error body-2">{error.message}</div>
      ) : timestamp ? (
        <div className="text-center body-2 text-muted">
          Synced <Tick timestamp={timestamp} />.{" "}
          <Button size="sm" appearance="transparent" onClick={() => onUserRefresh()}>
            Refresh
          </Button>
        </div>
      ) : null}
      <HeadlessShowAccounts
        walletState={state.walletState}
        accounts={state.accounts}
        setAccounts={setAccounts}
        setAccountName={setAccountName}
        loading={visualPending}
      />
      <ContactsSync contacts={state.walletState.contacts} onCreate={handleCreateContact} />
      {state.remoteAccounts.length > 0 ? (
        <div className="p-10 text-center text-warning body-2">
          {state.remoteAccounts.length} remote accounts not imported yet
        </div>
      ) : null}
      <HeadlessAddAccounts
        deviceId={deviceId}
        bridgeCache={bridgeCache}
        setAccounts={setAccounts}
      />

      <Actionable
        buttonTitle="Toggle WebSocket notifications"
        inputs={[watchConfig.notificationsEnabled]}
        action={enabled => !enabled}
        value={watchConfig.notificationsEnabled}
        setValue={notificationsEnabled =>
          typeof notificationsEnabled === "boolean" && setWatchConfig({ notificationsEnabled })
        }
        valueDisplay={v => (v ? "Listening" : "Not listening")}
      />
    </div>
  );
}

function HeadlessAddAccounts({
  deviceId,
  bridgeCache,
  setAccounts,
}: {
  deviceId: string;
  bridgeCache: BridgeCacheSystem;
  setAccounts: (_: (_: Account[]) => Account[]) => void;
}) {
  const addAccounts = useCallback(
    (accounts: Account[]) => {
      setAccounts(state => {
        const existingSet = new Set(state.map(a => a.id));
        return state.concat(accounts.filter(a => !existingSet.has(a.id)));
      });
    },
    [setAccounts],
  );

  const [disabled, setDisabled] = useState(false);

  const onSubmit = useCallback(
    (e: any) => {
      e.preventDefault();
      if (!e.target) return;
      const data = new FormData(e.target);
      const currencyId = data.get("currency");
      if (!currencyId) return;
      setDisabled(true);
      const currency = getCryptoCurrencyById(String(currencyId));
      const sub = appForCurrency(deviceId, currency, () =>
        defer(() => Promise.resolve(getCurrencyBridge(currency))).pipe(
          mergeMap(currencyBridge =>
            concat(
              from(bridgeCache.prepareCurrency(currency)).pipe(ignoreElements()),
              currencyBridge.scanAccounts({
                currency,
                deviceId,
                syncConfig: {
                  paginationConfig: {},
                  blacklistedTokenIds: [],
                },
              }),
            ),
          ),
        ),
      ).subscribe({
        next: (event: ScanAccountEvent) => {
          if (event.type === "discovered") {
            addAccounts([event.account]);
          }
        },
        complete: () => {
          setDisabled(false);
        },
        error: error => {
          console.error(error);
          setDisabled(false);
        },
      });
      return () => {
        sub.unsubscribe();
      };
    },
    [deviceId, addAccounts, bridgeCache],
  );
  return (
    <div className="p-10 text-center">
      <form onSubmit={onSubmit} className="flex items-center justify-center gap-8 flex-wrap">
        <label htmlFor="currency" className="body-2 text-base">
          Add accounts for
        </label>
        <select
          name="currency"
          id="currency"
          className="bg-base border border-base rounded-md px-8 py-6 body-2 text-base"
        >
          <option value="">Select a currency</option>
          {listCryptoCurrencies().map(c => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <Button size="sm" type="submit" disabled={disabled}>
          Search with device
        </Button>
      </form>
    </div>
  );
}

function AccountRow({
  account,
  walletState,
  setAccountName,
  removeAccount,
}: {
  account: Account;
  walletState: WalletState;
  setAccountName: (id: string, name: string) => void;
  removeAccount: (id: string) => void;
}) {
  const currency = getAccountCurrency(account);

  const ledgerId = currency.id;
  const ticker = currency.ticker;
  const network = currency.type === "TokenCurrency" ? currency.parentCurrencyId : undefined;
  const validSize = 20;

  return (
    <li className="flex items-center px-16 py-6 border-b border-base">
      <span className="mr-10 flex items-center">
        {currency.type === "TokenCurrency" ? (
          <CryptoIcon ledgerId={ledgerId} ticker={ticker} size={validSize} network={network} />
        ) : (
          <CryptoIcon ledgerId={ledgerId} ticker={ticker} size={validSize} />
        )}
      </span>
      <span className="flex-1 min-w-[50%]">
        <EditableAccountNameField
          name={accountNameWithDefaultSelector(walletState.accountNames, account)}
          setName={name => setAccountName(account.id, name)}
        />
      </span>
      <span className="body-2-semi-bold" style={{ color: getCurrencyColor(account.currency) }}>
        {formatCurrencyUnit(account.currency.units[0], account.balance, { showCode: true })}
      </span>
      <span className="flex-1" />
      <code className="body-4 pr-10 text-muted">{account.freshAddressPath}</code>
      <span>
        <Button
          size="sm"
          appearance="transparent"
          type="button"
          onClick={() => removeAccount(account.id)}
        >
          Remove
        </Button>
      </span>
    </li>
  );
}

function HeadlessShowAccounts({
  walletState,
  accounts,
  setAccounts,
  setAccountName,
  loading,
}: {
  walletState: WalletState;
  accounts: Account[];
  setAccounts: (_: (_: Account[]) => Account[]) => void;
  setAccountName: (id: string, name: string) => void;
  loading: boolean;
}) {
  const removeAccount = useCallback(
    (accountId: string) => {
      setAccounts(state => state.filter(a => a.id !== accountId));
    },
    [setAccounts],
  );

  if (accounts.length === 0) {
    return loading ? (
      <Loading />
    ) : (
      <div className="text-center body-1 text-muted">No accounts.</div>
    );
  }
  return (
    <ul className="p-0 mx-16 my-10 list-none">
      {accounts.map(account => (
        <AccountRow
          key={account.id}
          account={account}
          walletState={walletState}
          setAccountName={setAccountName}
          removeAccount={removeAccount}
        />
      ))}
    </ul>
  );
}

function EditableAccountNameField({
  name,
  setName,
}: {
  name: string;
  setName: (_: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name);
  useEffect(() => {
    setValue(name);
  }, [name]);
  const onEdit = useCallback(() => {
    setEditing(true);
  }, []);
  const onChange = useCallback((e: any) => {
    setValue(e.target.value);
  }, []);
  const onBlur = useCallback(() => {
    setName(value);
    setEditing(false);
  }, [setName, value]);
  const onSubmit = useCallback(
    (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setName(value);
      setEditing(false);
    },
    [setName, value],
  );
  return editing ? (
    <form onSubmit={onSubmit}>
      <input
        className="w-full body-2-semi-bold border-none outline-none bg-transparent p-0"
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        autoFocus
      />
    </form>
  ) : (
    <span className="w-full inline-block body-2-semi-bold cursor-pointer" onClick={onEdit}>
      {value}
    </span>
  );
}

function appForCurrency<T>(
  deviceId: string,
  currency: CryptoCurrency,
  job: () => Observable<T>,
): Observable<T> {
  return connectApp()({
    deviceId,
    deviceName: null,
    request: {
      appName: currency.managerAppName,
      allowPartialDependencies: false,
    },
  }).pipe(
    tap(e => console.log("connectApp", e)),
    find(e => e.type === "opened"),
    mergeMap(job),
  );
}
