import { useMemo, useState, useEffect, useRef, useCallback, RefObject } from "react";
import { useDispatch } from "react-redux";
import semver from "semver";
import { intervalToDuration } from "date-fns";
import { Account, AccountLike, AnyMessage, Operation, SignedOperation } from "@ledgerhq/types-live";
import { WalletHandlers, ServerConfig, WalletAPIServer } from "@ledgerhq/wallet-api-server";
import { Permission, RpcRequest } from "@ledgerhq/wallet-api-core";
import { first } from "rxjs/operators";
import { getEnv } from "@shared/env";
import { UserRefusedOnDevice } from "@ledgerhq/ledger-wallet-framework/errors";
import { type AccountNamesState } from "@domain/entity-account-name";
import { cryptoAssetsApi } from "@domain/api-currency-token";
import { ThunkDispatch, UnknownAction } from "@reduxjs/toolkit";
import { InfiniteData } from "@reduxjs/toolkit/query/react";
import type { TokensDataWithPagination, PageParam } from "@domain/api-currency-token";
import { Subject } from "rxjs";
import { StateDB } from "../hooks/useDBRaw";
import { useFeatureFlags } from "@features/platform-feature-flags";
import type { Feature, FeatureId } from "@shared/feature-flags";
import {
  accountToWalletAPIAccount,
  currencyToWalletAPICurrency,
  getAccountIdFromWalletAccountId,
  setWalletApiIdForAccountId,
  resolveWalletApiMaxSpendable,
} from "./converters";
import { selectMaxSpendableRows } from "@ledgerhq/ledger-wallet-framework/account/balances";
import { toMaxSpendableFilters } from "./maxSpendableFilters";
import { AccountPublicKeyUnavailable, SignPsbtAppNotAllowed } from "../errors";
import {
  isAppVersionInRange,
  isBitcoinSignPsbtOptionsAllowed,
  isWalletAPISupportedCurrency,
} from "./helpers";
import { WalletAPICurrency, AppManifest, WalletAPICustomHandlers, DiscoverDB } from "./types";
import { getMainAccount, getParentAccount } from "../account";
import { listSupportedCurrencies } from "../currencies";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { promiseAllBatched } from "@ledgerhq/live-promise";
import { TrackingAPI } from "./tracking";
import {
  bitcoinFamilyAccountGetXPubLogic,
  broadcastTransactionLogic,
  startExchangeLogic,
  completeExchangeLogic,
  CompleteExchangeRequest,
  CompleteExchangeUiRequest,
  receiveOnAccountLogic,
  signMessageLogic,
  signTransactionLogic,
  bitcoinFamilyAccountGetAddressLogic,
  bitcoinFamilyAccountGetAddressesLogic,
  accountGetPublicKeyLogic,
  bitcoinFamilyAccountGetPublicKeyLogic,
  signRawTransactionLogic,
  protectStorageLogic,
} from "./logic";
import { handlers as featureFlagsHandlers } from "./FeatureFlags";
import { getSignatureRequestGroupId } from "@features/platform-wallet-api-signature-cancel";
import { getAccountBridge } from "../bridge";

import openTransportAsSubject, { BidirectionalEvent } from "../hw/openTransportAsSubject";
import { AppResult } from "../hw/actions/app";
import { Transaction } from "../coin-modules/transaction-types";
import {
  DISCOVER_INITIAL_CATEGORY,
  INITIAL_PLATFORM_STATE,
  MAX_RECENTLY_USED_LENGTH,
} from "./constants";
import { LiveAppManifest } from "../platform/types";
import { ModularDrawerConfiguration } from "./ModularDrawer/types";
import { useCurrenciesUnderFeatureFlag } from "../modularDrawer/hooks/useCurrenciesUnderFeatureFlag";
import { bindUiFlowToSession, type BridgeSession } from "./bridgeSession";

export function safeGetRefValue<T>(ref: RefObject<T>): NonNullable<T> {
  if (!ref.current) {
    throw new Error("Ref objects doesn't have a current value");
  }
  return ref.current;
}

export function useSetWalletAPIAccounts(accounts: AccountLike[]): void {
  useEffect(() => {
    accounts.forEach(account => {
      setWalletApiIdForAccountId(account.id);
    });
  }, [accounts]);
}

export function useDAppManifestCurrencyIds(manifest: AppManifest) {
  return useMemo(() => {
    return (
      manifest.dapp?.networks.map(network => {
        return network.currency;
      }) ?? []
    );
  }, [manifest.dapp?.networks]);
}

export interface UiHook {
  "account.request": (params: {
    currencyIds?: string[];
    areCurrenciesFiltered?: boolean;
    useCase?: string;
    uiUseCase?: string;
    drawerConfiguration?: ModularDrawerConfiguration;
    onSuccess: (account: AccountLike, parentAccount: Account | undefined) => void;
    onCancel: () => void;
  }) => void;
  "account.receive": (params: {
    account: AccountLike;
    parentAccount: Account | undefined;
    accountAddress: string;
    onSuccess: (address: string) => void;
    onCancel: () => void;
    onError: (error: Error) => void;
  }) => void;
  // account.getPublicKey has no usable public key (e.g. a Tezos account that must be re-added).
  // The RPC still rejects; this only surfaces a native message to the user.
  "account.publicKeyUnavailable": (params: {
    account: AccountLike;
    parentAccount: Account | undefined;
  }) => void;
  "message.sign": (params: {
    account: AccountLike;
    message: AnyMessage;
    options: Parameters<WalletHandlers["message.sign"]>[0]["options"];
    /** Lets the Live App cancel the request through `custom.signature.cancel`. */
    requestGroupId?: string;
    onSuccess: (signature: string) => void;
    onError: (error: Error) => void;
    onCancel: () => void;
  }) => void;
  "storage.get": WalletHandlers["storage.get"];
  "storage.set": WalletHandlers["storage.set"];
  "transaction.signRaw": (params: {
    account: AccountLike;
    parentAccount: Account | undefined;
    transaction: string;
    broadcast?: boolean;
    options: Parameters<WalletHandlers["transaction.sign"]>[0]["options"];
    /** Lets the Live App cancel the request through `custom.signature.cancel`. */
    requestGroupId?: string;
    onSuccess: (signedOperation: SignedOperation) => void;
    onError: (error: Error) => void;
  }) => void;
  "transaction.sign": (params: {
    account: AccountLike;
    parentAccount: Account | undefined;
    signFlowInfos: {
      canEditFees: boolean;
      hasFeesProvided: boolean;
      liveTx: Partial<Transaction>;
    };
    options: Parameters<WalletHandlers["transaction.sign"]>[0]["options"];
    /** Lets the Live App cancel the request through `custom.signature.cancel`. */
    requestGroupId?: string;
    onSuccess: (signedOperation: SignedOperation) => void;
    onError: (error: Error) => void;
  }) => void | Promise<void>;
  "transaction.broadcast": (
    account: AccountLike,
    parentAccount: Account | undefined,
    mainAccount: Account,
    optimisticOperation: Operation,
  ) => void;
  "device.transport": (params: {
    appName: string | undefined;
    onSuccess: (result: AppResult) => void;
    onCancel: () => void;
  }) => void;
  "device.select": (params: {
    appName: string | undefined;
    onSuccess: (result: AppResult) => void;
    onCancel: () => void;
  }) => void;
  "exchange.start": (params: {
    exchangeType: "SWAP" | "FUND" | "SELL" | "SWAP_NG" | "SELL_NG" | "FUND_NG";
    onSuccess: (nonce: string) => void;
    onCancel: (error: Error) => void;
  }) => void;
  "exchange.complete": (params: {
    exchangeParams: CompleteExchangeUiRequest;
    onSuccess: (hash: string) => void;
    onCancel: (error: Error) => void;
  }) => void;
}

export function usePermission(manifest: AppManifest): Omit<Permission, "currencyIds"> {
  return useMemo(
    () => ({
      methodIds: manifest.permissions,
    }),
    [manifest],
  );
}

/** A server per bridge session: closing the session rejects its pending requests. */
class BridgeSessionWalletAPIServer extends WalletAPIServer {
  constructor(
    private readonly session: BridgeSession,
    config: ServerConfig,
    customHandlers: WalletAPICustomHandlers,
  ) {
    super(session, config, undefined, customHandlers);
  }

  protected onRequest(request: RpcRequest): Promise<unknown> {
    return this.session.cancelOnClose(super.onRequest(request));
  }
}

/**
 * The promise of a UI flow opened for a request: it also rejects once the session is closed, as
 * the callbacks of the flow are dropped then (`bindUiFlowToSession`). A signing flow awaits it
 * in `withLiveAppContext`, which can then restore the previous signing attribution.
 */
function sessionPromise<T>(
  session: BridgeSession,
  executor: (resolve: (value: T) => void, reject: (reason?: unknown) => void) => void,
): Promise<T> {
  return session.cancelOnClose(new Promise<T>(executor));
}

function useSessionUiFlow<P extends object, R>(
  session: BridgeSession,
  open: ((params: P) => R) | undefined,
): ((params: P) => R | undefined) | undefined {
  return useMemo(() => open && bindUiFlowToSession(session, open), [session, open]);
}

/**
 * The UI hooks of the dapp logic, bound to the session of the request: a request still preparing
 * when its session is closed (e.g. personal_sign) opens no UI, and its callbacks are dropped.
 */
export function useDappSessionUiHook(session: BridgeSession, uiHook: UiHook): UiHook {
  return useMemo(() => {
    const bind =
      <P extends object>(open: (params: P) => void) =>
      (params: P): void => {
        bindUiFlowToSession(session, open)(params);
      };
    return {
      ...uiHook,
      "account.request": bind(uiHook["account.request"]),
      "message.sign": bind(uiHook["message.sign"]),
      "transaction.sign": bind(uiHook["transaction.sign"]),
    };
  }, [session, uiHook]);
}

export function useConfig({
  appId,
  userId,
  tracking,
  wallet,
  mevProtected,
}: ServerConfig): ServerConfig {
  return useMemo(
    () => ({
      appId,
      userId,
      tracking,
      wallet,
      mevProtected,
    }),
    [appId, mevProtected, tracking, userId, wallet],
  );
}

type DeviceRequestParams = Parameters<WalletHandlers["device.select"]>[0];

function getDeviceMismatchError(
  modelId: NonNullable<AppResult["device"]>["modelId"],
  appAndVersion: AppResult["appAndVersion"],
  { appVersionRange, devices }: Pick<DeviceRequestParams, "appVersionRange" | "devices">,
): Error | undefined {
  if (devices && !devices.includes(modelId)) {
    return new Error("Device not in the devices list");
  }
  if (
    appVersionRange &&
    appAndVersion &&
    !isAppVersionInRange(appAndVersion.version, appVersionRange)
  ) {
    return new Error("App version doesn't satisfy the range");
  }
  return undefined;
}

function useDeviceTransport({ manifest, tracking }) {
  const ref = useRef<Subject<BidirectionalEvent> | undefined>(undefined);

  const subscribe = useCallback((deviceId: string) => {
    ref.current = openTransportAsSubject({ deviceId });

    ref.current.subscribe({
      complete: () => {
        ref.current = undefined;
      },
    });
  }, []);

  const close = useCallback(() => {
    ref.current?.complete();
  }, []);

  const exchange = useCallback<WalletHandlers["device.exchange"]>(
    ({ apduHex }) => {
      const subject$ = ref.current;

      return new Promise((resolve, reject) => {
        if (!subject$) {
          reject(new Error("No device transport"));
          return;
        }

        subject$.pipe(first(e => e.type === "device-response" || e.type === "error")).subscribe({
          next: e => {
            if (e.type === "device-response") {
              tracking.deviceExchangeSuccess(manifest);
              resolve(e.data);
              return;
            }
            if (e.type === "error") {
              tracking.deviceExchangeFail(manifest);
              reject(e.error || new Error("deviceExchange: unknown error"));
            }
          },
          error: error => {
            tracking.deviceExchangeFail(manifest);
            reject(error);
          },
        });

        subject$.next({ type: "input-frame", apduHex });
      });
    },
    [manifest, tracking],
  );

  useEffect(() => {
    return () => {
      ref.current?.complete();
    };
  }, []);

  return useMemo(() => ({ ref, subscribe, close, exchange }), [close, exchange, subscribe]);
}

export type useWalletAPIServerOptions = {
  accountNames: AccountNamesState;
  manifest: AppManifest;
  accounts: AccountLike[];
  tracking: TrackingAPI;
  config: ServerConfig;
  webviewHook: {
    reload: () => void;
  };
  /**
   * Transport of the server: one server runs per session, i.e. per main-frame origin.
   * The webview host feeds it the messages it accepted (see `useBridgeSession`).
   */
  bridgeSession: BridgeSession;
  uiHook: Partial<UiHook>;
  customHandlers?: WalletAPICustomHandlers;
};

/**
 * Max parallel CAL token lookups in the `currency.list` handler.
 *
 * CAL exposes no bulk id endpoint - verified: `?id=a,b,c` returns an empty array with
 * no error and `?id=a&id=b` is rejected 400 - so a live app asking for hundreds of
 * tokens means hundreds of requests. The Buy screen currently asks for 736 of them.
 *
 * The bound exists for correctness. Unbounded, the connection pool is exhausted and a
 * large share of the lookups fail; a failed lookup returns null and is dropped silently
 * below, so unbounded fan-out yields a quietly incomplete currency list. Measured with
 * the real ids against the real CAL API: unbounded = 75.6s with 251 of 627 failing;
 * bounded = none failing.
 *
 * It is NOT a way to make the call fast, and raising it makes things worse. Measured
 * on an Android emulator with the same 624 lookups:
 *
 *   bound 10 -> 67.5s, mean 747ms per request,  9.24 req/s
 *   bound 25 -> 88.8s, mean 2369ms per request, 7.03 req/s
 *
 * The pipe is throughput-limited, not latency-limited: the extra concurrency bought
 * nothing but queueing and cost 24% of the throughput. Whatever the ceiling is, more
 * parallelism does not raise it. The only lever that moves this number is asking for
 * fewer tokens - see QAA-1497.
 */
export const TOKEN_LOOKUP_CONCURRENCY = 10;

export function useWalletAPIServer({
  accountNames,
  manifest,
  accounts,
  tracking,
  config,
  webviewHook,
  uiHook,
  customHandlers,
  bridgeSession,
}: useWalletAPIServerOptions): {
  server: WalletAPIServer;
  onLoad: () => void;
  onReload: () => void;
  onLoadError: () => void;
  widgetLoaded: boolean;
} {
  const {
    "storage.get": uiStorageGet,
    "storage.set": uiStorageSet,
    "transaction.broadcast": uiTxBroadcast,
  } = uiHook;
  const uiAccountRequest = useSessionUiFlow(bridgeSession, uiHook["account.request"]);
  const uiAccountReceive = useSessionUiFlow(bridgeSession, uiHook["account.receive"]);
  const uiAccountPublicKeyUnavailable = useSessionUiFlow(
    bridgeSession,
    uiHook["account.publicKeyUnavailable"],
  );
  const uiMessageSign = useSessionUiFlow(bridgeSession, uiHook["message.sign"]);
  const uiTxSign = useSessionUiFlow(bridgeSession, uiHook["transaction.sign"]);
  const uiTxSignRaw = useSessionUiFlow(bridgeSession, uiHook["transaction.signRaw"]);
  const uiDeviceTransport = useSessionUiFlow(bridgeSession, uiHook["device.transport"]);
  const uiDeviceSelect = useSessionUiFlow(bridgeSession, uiHook["device.select"]);
  const uiExchangeStart = useSessionUiFlow(bridgeSession, uiHook["exchange.start"]);
  const uiExchangeComplete = useSessionUiFlow(bridgeSession, uiHook["exchange.complete"]);

  // Enables the proper typing on dispatch with RTK
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const dispatch = useDispatch<ThunkDispatch<any, any, UnknownAction>>();
  const { deactivatedCurrencyIds } = useCurrenciesUnderFeatureFlag();
  const flags = useFeatureFlags();
  const getFeature = useCallback((id: FeatureId): Feature | null => flags[id] ?? null, [flags]);
  const permission = usePermission(manifest);
  const [widgetLoaded, setWidgetLoaded] = useState(false);

  // We need to set the wallet API account IDs mapping upfront
  // If we don't want the map to be empty when requesting an account
  useSetWalletAPIAccounts(accounts);

  // Merge featureFlags handler with customHandlers
  const mergedCustomHandlers = useMemo(() => {
    const featureFlagsHandlersInstance = featureFlagsHandlers({ manifest, getFeature });

    return {
      ...featureFlagsHandlersInstance,
      ...customHandlers,
    };
  }, [manifest, customHandlers, getFeature]);

  // A new server for each session: the effects below register its handlers, config and
  // permissions again. Config and custom handlers are kept up to date by those effects.
  const server = useMemo<WalletAPIServer>(
    () => new BridgeSessionWalletAPIServer(bridgeSession, config, mergedCustomHandlers),
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [bridgeSession],
  );

  useEffect(() => {
    if (mergedCustomHandlers) {
      server.setCustomHandlers(mergedCustomHandlers);
    }
  }, [mergedCustomHandlers, server]);

  useEffect(() => {
    server.setConfig(config);
  }, [config, server]);

  useEffect(() => {
    server.setPermissions(permission);
  }, [permission, server]);

  useEffect(() => {
    tracking.load(manifest);
  }, [tracking, manifest.id]);

  // TODO: refactor each handler into its own logic function for clarity
  useEffect(() => {
    server.setHandler("currency.list", async ({ currencyIds }) => {
      // 1. Parse manifest currency patterns to determine what to include
      const manifestCurrencyIds = manifest.currencies === "*" ? ["**"] : manifest.currencies;

      // 2. Apply query filter early - intersect with manifest patterns
      const queryCurrencyIdsSet = currencyIds ? new Set(currencyIds) : undefined;
      let effectiveCurrencyIds = manifestCurrencyIds;

      if (queryCurrencyIdsSet) {
        // If we have a query filter, narrow down what we need to fetch
        effectiveCurrencyIds = manifestCurrencyIds.flatMap(manifestId => {
          if (manifestId === "**") {
            // Query can ask for anything, so use the query list
            return [...queryCurrencyIdsSet];
          } else if (manifestId.endsWith("/**")) {
            // Pattern like "ethereum/**" - keep tokens from query that match this family
            const family = manifestId.slice(0, -3);
            return [...queryCurrencyIdsSet].filter(qId => qId.startsWith(`${family}/`));
          } else if (queryCurrencyIdsSet.has(manifestId)) {
            // Specific currency/token that's in the query
            return [manifestId];
          }
          // Not in query, skip it
          return [];
        });
      }

      // 3. Parse effective currency IDs to determine what to fetch
      const includeAllCurrencies = effectiveCurrencyIds.includes("**");
      const specificCurrencies = new Set<string>();
      const tokenFamilies = new Set<string>();
      const specificTokenIds = new Set<string>();

      for (const id of effectiveCurrencyIds) {
        if (id === "**") {
          // Already handled above
          continue;
        } else if (id.endsWith("/**")) {
          // Pattern like "ethereum/**" or "solana/**" - include tokens for this family
          const family = id.slice(0, -3);
          tokenFamilies.add(family);
          // Additionally include the parent currency itself
          specificCurrencies.add(family);
        } else if (id.includes("/")) {
          // Specific token ID like "ethereum/erc20/usd__coin"
          specificTokenIds.add(id);
        } else {
          // Specific currency like "bitcoin" or "ethereum"
          specificCurrencies.add(id);
        }
      }

      // 4. Gather all supported parent currencies
      const allCurrencies = listSupportedCurrencies().reduce<WalletAPICurrency[]>((acc, c) => {
        if (isWalletAPISupportedCurrency(c) && !deactivatedCurrencyIds.has(c.id))
          acc.push(currencyToWalletAPICurrency(c));
        return acc;
      }, []);

      // 5. Determine which currencies to include based on patterns
      let includedCurrencies: WalletAPICurrency[] = [];
      if (includeAllCurrencies) {
        includedCurrencies = allCurrencies;
      } else {
        includedCurrencies = allCurrencies.filter(c => specificCurrencies.has(c.id));
      }

      // 6. Fetch specific tokens by ID if any.
      // One request per token — CAL has no bulk id lookup — and the Buy screen asks for
      // 736. See TOKEN_LOOKUP_CONCURRENCY for why this is bounded and why at that value.
      const specificTokens: WalletAPICurrency[] = [];
      if (specificTokenIds.size > 0) {
        const resolvedTokens = await promiseAllBatched(
          TOKEN_LOOKUP_CONCURRENCY,
          [...specificTokenIds],
          async tokenId => {
            try {
              const token = await getCryptoAssetsStore().findTokenById(tokenId);
              return token ? currencyToWalletAPICurrency(token) : null;
            } catch {
              return null;
            }
          },
        );
        specificTokens.push(...resolvedTokens.filter((t): t is WalletAPICurrency => t !== null));
      }

      // 7. Determine which token families to fetch (only if not already fetched as specific tokens)
      const familiesToFetch = new Set<string>();
      if (includeAllCurrencies) {
        // Fetch tokens for all currency families
        allCurrencies.forEach(c => {
          if (c.type === "CryptoCurrency") familiesToFetch.add(c.family);
        });
      } else if (tokenFamilies.size > 0) {
        // Only fetch tokens for families explicitly marked with /**
        tokenFamilies.forEach(family => familiesToFetch.add(family));
      }

      // 8. Fetch tokens for relevant families
      const fetchAllPagesForFamily = async (family: string) => {
        const args = { networkFamily: family, pageSize: 1000 };
        let hasNextPage = true;
        let data: InfiniteData<TokensDataWithPagination, PageParam> | undefined;

        while (hasNextPage) {
          const querySub = dispatch(
            cryptoAssetsApi.endpoints.getTokensData.initiate(
              args,
              data ? { direction: "forward" } : undefined,
            ),
          );

          try {
            const result = await querySub;
            data = result.data;
            hasNextPage = result.hasNextPage;
            if (result.error) throw result.error;
          } finally {
            querySub.unsubscribe();
          }
        }

        return (data?.pages ?? []).flatMap(p => p.tokens);
      };

      const tokensByFamily = await Promise.all(
        [...familiesToFetch].map(f => fetchAllPagesForFamily(f)),
      );

      // 9. Combine all results (no additional filter needed since we pre-filtered)
      const result = tokensByFamily.reduce<WalletAPICurrency[]>(
        (acc, tokens) => [...acc, ...tokens.map(t => currencyToWalletAPICurrency(t))],
        [...includedCurrencies, ...specificTokens],
      );

      return result;
    });
  }, [accountNames, manifest, server, tracking, dispatch, deactivatedCurrencyIds]);

  useEffect(() => {
    server.setHandler("account.list", ({ currencyIds }) => {
      // 1. Parse manifest currency patterns to determine what to include
      const manifestCurrencyIds = manifest.currencies === "*" ? ["**"] : manifest.currencies;

      // 2. Apply query filter early - intersect with manifest patterns
      const queryCurrencyIdsSet = currencyIds ? new Set(currencyIds) : undefined;
      let effectiveCurrencyIds = manifestCurrencyIds;

      if (queryCurrencyIdsSet) {
        // If we have a query filter, narrow down what we need to check
        effectiveCurrencyIds = manifestCurrencyIds.flatMap(manifestId => {
          if (manifestId === "**") {
            // Query can ask for anything, so use the query list
            return [...queryCurrencyIdsSet];
          } else if (manifestId.endsWith("/**")) {
            // Pattern like "ethereum/**" - keep tokens from query that match this family
            const family = manifestId.slice(0, -3);
            return [...queryCurrencyIdsSet].filter(qId => qId.startsWith(`${family}/`));
          } else if (queryCurrencyIdsSet.has(manifestId)) {
            // Specific currency/token that's in the query
            return [manifestId];
          }
          // Not in query, skip it
          return [];
        });
      }

      // 3. Build a set of allowed currency IDs based on effective patterns
      const allowedCurrencyIds = new Set<string>();
      const includeAllCurrencies = effectiveCurrencyIds.includes("**");
      const tokenFamilyPrefixes = new Set<string>();

      for (const id of effectiveCurrencyIds) {
        if (id === "**") {
          // Will match all currencies
          continue;
        } else if (id.endsWith("/**")) {
          // Pattern like "ethereum/**" - store prefix for matching
          const family = id.slice(0, -3);
          tokenFamilyPrefixes.add(family);
        } else {
          // Specific currency/token ID
          allowedCurrencyIds.add(id);
        }
      }

      // 4. Filter accounts based on effective currency IDs
      const filteredAccounts = accounts.filter(account => {
        const accountCurrencyId =
          account.type === "TokenAccount" ? account.token.id : account.currency.id;
        const parentCurrencyId =
          account.type === "TokenAccount" ? account.token.parentCurrencyId : account.currency.id;

        // Check if account currency ID matches the effective patterns
        return (
          includeAllCurrencies ||
          allowedCurrencyIds.has(accountCurrencyId) ||
          tokenFamilyPrefixes.has(parentCurrencyId)
        );
      });

      return filteredAccounts.map(account =>
        accountToWalletAPIAccount(accountNames, account, getParentAccount(account, accounts)),
      );
    });
  }, [accountNames, manifest, server, accounts]);

  useEffect(() => {
    if (!uiAccountRequest) return;

    server.setHandler(
      "account.request",
      async ({ currencyIds, drawerConfiguration, areCurrenciesFiltered, useCase, uiUseCase }) => {
        tracking.requestAccountRequested(manifest);
        return new Promise((resolve, reject) => {
          let done = false;
          try {
            uiAccountRequest({
              currencyIds,
              drawerConfiguration,
              areCurrenciesFiltered,
              useCase,
              uiUseCase,
              onSuccess: (account: AccountLike, parentAccount: Account | undefined) => {
                if (done) return;
                done = true;
                try {
                  tracking.requestAccountSuccess(manifest);
                  resolve(accountToWalletAPIAccount(accountNames, account, parentAccount));
                } catch (error) {
                  tracking.requestAccountFail(manifest);
                  reject(error);
                }
              },
              onCancel: () => {
                if (done) return;
                done = true;
                tracking.requestAccountFail(manifest);
                reject(new Error("Canceled by user"));
              },
            });
          } catch (error) {
            tracking.requestAccountFail(manifest);
            reject(error);
          }
        });
      },
    );
  }, [accountNames, manifest, server, tracking, uiAccountRequest]);

  useEffect(() => {
    if (!uiAccountReceive) return;

    server.setHandler("account.receive", ({ accountId, tokenCurrency }) =>
      receiveOnAccountLogic(
        accountNames,
        { manifest, accounts, tracking },
        accountId,
        (account, parentAccount, accountAddress) =>
          new Promise((resolve, reject) => {
            let done = false;
            return uiAccountReceive({
              account,
              parentAccount,
              accountAddress,
              onSuccess: accountAddress => {
                if (done) return;
                done = true;
                tracking.receiveSuccess(manifest);
                resolve(accountAddress);
              },
              onCancel: () => {
                if (done) return;
                done = true;
                tracking.receiveFail(manifest);
                reject(new Error("User cancelled"));
              },
              onError: error => {
                if (done) return;
                done = true;
                tracking.receiveFail(manifest);
                reject(error);
              },
            });
          }),
        tokenCurrency,
      ),
    );
  }, [accountNames, accounts, manifest, server, tracking, uiAccountReceive]);

  useEffect(() => {
    if (!uiMessageSign) return;

    server.setHandler("message.sign", ({ accountId, message, options, meta }) =>
      signMessageLogic(
        { manifest, accounts, tracking },
        accountId,
        message.toString("hex"),
        (account: AccountLike, message: AnyMessage) =>
          sessionPromise(bridgeSession, (resolve, reject) => {
            let done = false;
            return uiMessageSign({
              account,
              message,
              options,
              requestGroupId: getSignatureRequestGroupId(meta),
              onSuccess: signature => {
                if (done) return;
                done = true;
                tracking.signMessageSuccess(manifest);
                resolve(
                  signature.startsWith("0x")
                    ? Buffer.from(signature.replace("0x", ""), "hex")
                    : Buffer.from(signature),
                );
              },
              onCancel: () => {
                if (done) return;
                done = true;
                tracking.signMessageFail(manifest);
                reject(new UserRefusedOnDevice());
              },
              onError: error => {
                if (done) return;
                done = true;
                tracking.signMessageFail(manifest);
                reject(error);
              },
            });
          }),
      ),
    );
  }, [bridgeSession, accounts, manifest, server, tracking, uiMessageSign]);

  useEffect(() => {
    if (!uiStorageGet) return;

    server.setHandler("storage.get", protectStorageLogic(manifest, uiStorageGet));
  }, [manifest, server, uiStorageGet]);

  useEffect(() => {
    if (!uiStorageSet) return;

    server.setHandler("storage.set", protectStorageLogic(manifest, uiStorageSet));
  }, [manifest, server, uiStorageSet]);

  useEffect(() => {
    if (!uiTxSignRaw) return;

    server.setHandler("bitcoin.signPsbt", async ({ accountId, psbt, broadcast, options, meta }) => {
      const signedOperation = await signRawTransactionLogic(
        { manifest, accounts, tracking },
        accountId,
        psbt,
        (account, parentAccount, tx) =>
          sessionPromise(bridgeSession, (resolve, reject) => {
            const { currency } = getMainAccount(account, parentAccount);
            if (!isBitcoinSignPsbtOptionsAllowed(currency, options)) {
              tracking.signRawTransactionFail(manifest);
              reject(
                new SignPsbtAppNotAllowed(
                  `Device app "${options?.hwAppId}" is not allowed for ${currency.id}`,
                ),
              );
              return;
            }
            let done = false;
            return uiTxSignRaw({
              account,
              parentAccount,
              transaction: tx,
              broadcast,
              options,
              requestGroupId: getSignatureRequestGroupId(meta),
              onSuccess: signedOperation => {
                if (done) return;
                done = true;
                tracking.signRawTransactionSuccess(manifest);
                resolve(signedOperation);
              },
              onError: error => {
                if (done) return;
                done = true;
                tracking.signRawTransactionFail(manifest);
                reject(error);
              },
            });
          }),
      );

      const rawData = signedOperation.rawData;
      if (!rawData || typeof rawData.psbtSigned !== "string") {
        throw new Error("Missing psbtSigned in signed operation rawData");
      }
      const psbtSigned = rawData.psbtSigned;

      if (broadcast) {
        const txHash = await broadcastTransactionLogic(
          { manifest, accounts, tracking },
          accountId,
          signedOperation,
          async (account, parentAccount, signedOperation) => {
            const bridge = await getAccountBridge(account, parentAccount);
            // The main frame may have moved to another origin while the bridge was prepared.
            bridgeSession.assertOpen();
            const mainAccount = getMainAccount(account, parentAccount);

            let optimisticOperation: Operation = signedOperation.operation;

            const networkId =
              account.type === "TokenAccount"
                ? account.token.parentCurrencyId
                : account.currency.id;

            const broadcastTrackingData = {
              sourceCurrency:
                account.type === "TokenAccount" ? account.token.name : account.currency.name,
              network: networkId,
            };

            if (!getEnv("DISABLE_TRANSACTION_BROADCAST")) {
              try {
                optimisticOperation = await bridge.broadcast({
                  account: mainAccount,
                  signedOperation,
                });
                tracking.broadcastSuccess(manifest, broadcastTrackingData);
              } catch (error) {
                tracking.broadcastFail(manifest, broadcastTrackingData);
                throw error;
              }
            }

            if (uiTxBroadcast) {
              uiTxBroadcast(account, parentAccount, mainAccount, optimisticOperation);
            }

            return optimisticOperation.hash;
          },
        );

        return { psbtSigned, txHash };
      }

      return { psbtSigned };
    });
  }, [
    bridgeSession,
    accounts,
    config.mevProtected,
    manifest,
    server,
    tracking,
    uiTxBroadcast,
    uiTxSignRaw,
  ]);

  useEffect(() => {
    if (!uiTxSign) return;

    server.setHandler(
      "transaction.sign",
      async ({ accountId, tokenCurrency, transaction, options, meta }) => {
        let family: string | undefined;
        const signedOperation = await signTransactionLogic(
          { manifest, accounts, tracking },
          accountId,
          transaction,
          (account, parentAccount, signFlowInfos) => {
            family = getMainAccount(account, parentAccount).currency.family;
            return sessionPromise(bridgeSession, (resolve, reject) => {
              let done = false;
              return uiTxSign({
                account,
                parentAccount,
                signFlowInfos,
                options,
                requestGroupId: getSignatureRequestGroupId(meta),
                onSuccess: signedOperation => {
                  if (done) return;
                  done = true;
                  tracking.signTransactionSuccess(manifest);
                  resolve(signedOperation);
                },
                onError: error => {
                  if (done) return;
                  done = true;
                  tracking.signTransactionFail(manifest);
                  reject(error);
                },
              });
            });
          },
          tokenCurrency,
        );

        return family === "solana"
          ? Buffer.from(signedOperation.signature, "base64")
          : Buffer.from(signedOperation.signature);
      },
    );
  }, [bridgeSession, accounts, manifest, server, tracking, uiTxSign]);

  useEffect(() => {
    if (!uiTxSignRaw) return;

    server.setHandler(
      "transaction.signRaw",
      async ({ accountId, transaction, broadcast, options, meta }) => {
        let family: string | undefined;
        const signedOperation = await signRawTransactionLogic(
          { manifest, accounts, tracking },
          accountId,
          transaction,
          (account, parentAccount, tx) =>
            sessionPromise(bridgeSession, (resolve, reject) => {
              family = getMainAccount(account, parentAccount).currency.family;
              let done = false;
              return uiTxSignRaw({
                account,
                parentAccount,
                transaction: tx,
                broadcast,
                options,
                requestGroupId: getSignatureRequestGroupId(meta),
                onSuccess: signedOperation => {
                  if (done) return;
                  done = true;
                  tracking.signRawTransactionSuccess(manifest);
                  resolve(signedOperation);
                },
                onError: error => {
                  if (done) return;
                  done = true;
                  tracking.signRawTransactionFail(manifest);
                  reject(error);
                },
              });
            }),
        );

        let hash: string | undefined;
        if (broadcast) {
          hash = await broadcastTransactionLogic(
            { manifest, accounts, tracking },
            accountId,
            signedOperation,
            async (account, parentAccount, signedOperation) => {
              const bridge = await getAccountBridge(account, parentAccount);
              // The main frame may have moved to another origin while the bridge was prepared.
              bridgeSession.assertOpen();
              const mainAccount = getMainAccount(account, parentAccount);

              const networkId =
                account.type === "TokenAccount"
                  ? account.token.parentCurrencyId
                  : account.currency.id;

              const broadcastTrackingData = {
                sourceCurrency:
                  account.type === "TokenAccount" ? account.token.name : account.currency.name,
                network: networkId,
              };

              let optimisticOperation: Operation = signedOperation.operation;

              if (!getEnv("DISABLE_TRANSACTION_BROADCAST")) {
                try {
                  optimisticOperation = await bridge.broadcast({
                    account: mainAccount,
                    signedOperation,
                    broadcastConfig: {
                      mevProtected: !!config.mevProtected,
                      source: { type: "live-app", name: manifest.id },
                    },
                  });
                  tracking.broadcastSuccess(manifest, broadcastTrackingData);
                } catch (error) {
                  tracking.broadcastFail(manifest, broadcastTrackingData);
                  throw error;
                }
              }

              uiTxBroadcast &&
                uiTxBroadcast(account, parentAccount, mainAccount, optimisticOperation);

              return optimisticOperation.hash;
            },
          );
        }

        return {
          // Consumers decode `signedTransactionHex` as hex; `combine` returns base64.
          signedTransactionHex:
            family === "solana"
              ? Buffer.from(signedOperation.signature, "base64").toString("hex")
              : signedOperation.signature,
          transactionHash: hash,
        };
      },
    );
  }, [
    bridgeSession,
    accounts,
    config.mevProtected,
    manifest,
    server,
    tracking,
    uiTxBroadcast,
    uiTxSignRaw,
  ]);

  useEffect(() => {
    if (!uiTxSign) return;

    server.setHandler(
      "transaction.signAndBroadcast",
      async ({ accountId, tokenCurrency, transaction, options, meta }) => {
        const sponsored = transaction.family === "ethereum" && transaction.sponsored;
        // isEmbedded, partner and swapEntryPoint are passed via meta (not transaction) as they're tracking params, not tx properties
        const isEmbeddedSwap = (meta as { isEmbedded?: boolean } | undefined)?.isEmbedded;
        const partner = (meta as { partner?: string } | undefined)?.partner;
        const swapEntryPoint = (meta as { swapEntryPoint?: string } | undefined)?.swapEntryPoint;

        const signedTransaction = await signTransactionLogic(
          { manifest, accounts, tracking },
          accountId,
          transaction,
          (account, parentAccount, signFlowInfos) =>
            sessionPromise(bridgeSession, (resolve, reject) => {
              let done = false;
              return uiTxSign({
                account,
                parentAccount,
                signFlowInfos,
                options,
                requestGroupId: getSignatureRequestGroupId(meta),
                onSuccess: signedOperation => {
                  if (done) return;
                  done = true;
                  tracking.signTransactionSuccess(
                    manifest,
                    isEmbeddedSwap,
                    partner,
                    swapEntryPoint,
                  );
                  resolve(signedOperation);
                },
                onError: error => {
                  if (done) return;
                  done = true;
                  tracking.signTransactionFail(manifest, isEmbeddedSwap, partner, swapEntryPoint);
                  reject(error);
                },
              });
            }),
          tokenCurrency,
          isEmbeddedSwap,
          partner,
          swapEntryPoint,
        );

        return broadcastTransactionLogic(
          { manifest, accounts, tracking },
          accountId,
          signedTransaction,
          async (account, parentAccount, signedOperation) => {
            const bridge = await getAccountBridge(account, parentAccount);
            // The main frame may have moved to another origin while the bridge was prepared.
            bridgeSession.assertOpen();
            const mainAccount = getMainAccount(account, parentAccount);

            const networkId =
              account.type === "TokenAccount"
                ? account.token.parentCurrencyId
                : account.currency.id;

            const broadcastTrackingData = {
              isEmbeddedSwap,
              swapEntryPoint,
              partner,
              sourceCurrency:
                account.type === "TokenAccount" ? account.token.name : account.currency.name,
              network: networkId,
            };

            let optimisticOperation: Operation = signedOperation.operation;

            if (!getEnv("DISABLE_TRANSACTION_BROADCAST")) {
              try {
                optimisticOperation = await bridge.broadcast({
                  account: mainAccount,
                  signedOperation,
                  broadcastConfig: {
                    mevProtected: !!config.mevProtected,
                    sponsored,
                    source: { type: "live-app", name: manifest.id },
                  },
                });
                tracking.broadcastSuccess(manifest, broadcastTrackingData);
              } catch (error) {
                tracking.broadcastFail(manifest, broadcastTrackingData);
                throw error;
              }
            }

            uiTxBroadcast &&
              uiTxBroadcast(account, parentAccount, mainAccount, optimisticOperation);

            return optimisticOperation.hash;
          },
          tokenCurrency,
        );
      },
    );
  }, [
    bridgeSession,
    accounts,
    config.mevProtected,
    manifest,
    server,
    tracking,
    uiTxBroadcast,
    uiTxSign,
  ]);

  const onLoad = useCallback(() => {
    tracking.loadSuccess(manifest);
    setWidgetLoaded(true);
  }, [manifest, tracking]);

  const onReload = useCallback(() => {
    tracking.reload(manifest);
    setWidgetLoaded(false);

    webviewHook.reload();
  }, [manifest, tracking, webviewHook]);

  const onLoadError = useCallback(() => {
    tracking.loadFail(manifest);
  }, [manifest, tracking]);

  const device = useDeviceTransport({ manifest, tracking });

  // A device opened by the previous origin is not handed over to the next one. `close` is stable:
  // a manifest or tracking update (new `device`) keeps the transport of the same session.
  const { close: closeDevice } = device;
  useEffect(() => () => closeDevice(), [closeDevice, server]);

  useEffect(() => {
    if (!uiDeviceTransport) return;

    server.setHandler(
      "device.transport",
      ({ appName, appVersionRange, devices }) =>
        new Promise((resolve, reject) => {
          if (device.ref.current) {
            return reject(new Error("Device already opened"));
          }
          if (appVersionRange && !semver.validRange(appVersionRange)) {
            return reject(new Error("Invalid appVersionRange"));
          }

          tracking.deviceTransportRequested(manifest);

          let done = false;
          return uiDeviceTransport({
            appName,
            onSuccess: ({ device: deviceParam, appAndVersion }) => {
              if (done) return;
              done = true;
              if (!deviceParam) {
                tracking.deviceTransportFail(manifest);
                reject(new Error("No device"));
                return;
              }
              const mismatch = getDeviceMismatchError(deviceParam.modelId, appAndVersion, {
                appVersionRange,
                devices,
              });
              if (mismatch) {
                tracking.deviceTransportFail(manifest);
                reject(mismatch);
                return;
              }
              tracking.deviceTransportSuccess(manifest);
              // TODO handle appFirmwareRange & seeded params
              device.subscribe(deviceParam.deviceId);
              resolve("1");
            },
            onCancel: () => {
              if (done) return;
              done = true;
              tracking.deviceTransportFail(manifest);
              reject(new Error("User cancelled"));
            },
          });
        }),
    );
  }, [device, manifest, server, tracking, uiDeviceTransport]);

  useEffect(() => {
    if (!uiDeviceSelect) return;

    server.setHandler(
      "device.select",
      ({ appName, appVersionRange, devices }) =>
        new Promise((resolve, reject) => {
          if (device.ref.current) {
            return reject(new Error("Device already opened"));
          }
          if (appVersionRange && !semver.validRange(appVersionRange)) {
            return reject(new Error("Invalid appVersionRange"));
          }

          tracking.deviceSelectRequested(manifest);

          let done = false;
          return uiDeviceSelect({
            appName,
            onSuccess: ({ device: deviceParam, appAndVersion }) => {
              if (done) return;
              done = true;
              if (!deviceParam) {
                tracking.deviceSelectFail(manifest);
                reject(new Error("No device"));
                return;
              }
              const mismatch = getDeviceMismatchError(deviceParam.modelId, appAndVersion, {
                appVersionRange,
                devices,
              });
              if (mismatch) {
                tracking.deviceSelectFail(manifest);
                reject(mismatch);
                return;
              }
              tracking.deviceSelectSuccess(manifest);
              resolve(deviceParam.deviceId);
            },
            onCancel: () => {
              if (done) return;
              done = true;
              tracking.deviceSelectFail(manifest);
              reject(new Error("User cancelled"));
            },
          });
        }),
    );
  }, [device.ref, manifest, server, tracking, uiDeviceSelect]);

  useEffect(() => {
    server.setHandler("device.open", params => {
      if (device.ref.current) {
        return Promise.reject(new Error("Device already opened"));
      }

      tracking.deviceOpenRequested(manifest);

      device.subscribe(params.deviceId);
      return "1";
    });
  }, [device, manifest, server, tracking]);

  useEffect(() => {
    server.setHandler("device.exchange", params => {
      if (!device.ref.current) {
        return Promise.reject(new Error("No device opened"));
      }

      tracking.deviceExchangeRequested(manifest);

      return device.exchange(params);
    });
  }, [device, manifest, server, tracking]);

  useEffect(() => {
    server.setHandler("device.close", ({ transportId }) => {
      if (!device.ref.current) {
        return Promise.reject(new Error("No device opened"));
      }

      tracking.deviceCloseRequested(manifest);

      device.close();

      tracking.deviceCloseSuccess(manifest);

      return Promise.resolve(transportId);
    });
  }, [device, manifest, server, tracking]);

  useEffect(() => {
    server.setHandler("bitcoin.getAddress", ({ accountId, derivationPath }) => {
      return bitcoinFamilyAccountGetAddressLogic(
        { manifest, accounts, tracking },
        accountId,
        derivationPath,
      );
    });
  }, [accounts, manifest, server, tracking]);

  useEffect(() => {
    server.setHandler("bitcoin.getAddresses", ({ accountId, intentions }) => {
      return bitcoinFamilyAccountGetAddressesLogic(
        { manifest, accounts, tracking },
        accountId,
        intentions,
      );
    });
  }, [accounts, manifest, server, tracking]);

  useEffect(() => {
    server.setHandler("bitcoin.getPublicKey", ({ accountId, derivationPath }) => {
      return bitcoinFamilyAccountGetPublicKeyLogic(
        { manifest, accounts, tracking },
        accountId,
        derivationPath,
      );
    });
  }, [accounts, manifest, server, tracking]);

  useEffect(() => {
    server.setHandler(
      "account.getMaxSpendable",
      async ({ accountId, pools, private: isPrivate }) => {
        const localAccountId = getAccountIdFromWalletAccountId(accountId);
        if (!localAccountId) {
          throw new Error(`accountId ${accountId} unknown`);
        }

        const account = accounts.find(item => item.id === localAccountId);
        if (!account) {
          throw new Error("account not found");
        }

        const parentAccount = getParentAccount(account, accounts);
        const filters = toMaxSpendableFilters({ pools, private: isPrivate });
        // Outside the resolver's catch: an unsupported filter is reported as such to the live app.
        if (filters) selectMaxSpendableRows(account, filters);
        const maxSpendable = await resolveWalletApiMaxSpendable(account, parentAccount, filters);
        if (maxSpendable === undefined) {
          throw new Error("account.getMaxSpendable failed");
        }

        return maxSpendable.toFixed(0);
      },
    );
  }, [accounts, server]);

  useEffect(() => {
    server.setHandler("account.getPublicKey", async ({ accountId }) => {
      try {
        return await accountGetPublicKeyLogic({ manifest, accounts, tracking }, accountId);
      } catch (error) {
        // Surface a native message, then let the RPC reject as before. Match by name (not just
        // instanceof, per createCustomErrorClass) so it holds even if the error loses its
        // prototype (e.g. serialized to a plain object across a transport).
        const isPublicKeyUnavailable =
          error instanceof AccountPublicKeyUnavailable ||
          (typeof error === "object" &&
            error !== null &&
            (error as { name?: unknown }).name === "AccountPublicKeyUnavailable");
        if (isPublicKeyUnavailable && uiAccountPublicKeyUnavailable) {
          try {
            const localAccountId = getAccountIdFromWalletAccountId(accountId);
            const account = localAccountId
              ? accounts.find(a => a.id === localAccountId)
              : undefined;
            if (account) {
              uiAccountPublicKeyUnavailable({
                account,
                // getParentAccount returns the account itself for a main account; a real parent
                // only exists for token accounts.
                parentAccount:
                  account.type === "TokenAccount" ? getParentAccount(account, accounts) : undefined,
              });
            }
          } catch {
            // Best-effort native prompt: never let a UI failure replace the original RPC rejection.
          }
        }
        throw error;
      }
    });
  }, [accounts, manifest, server, tracking, uiAccountPublicKeyUnavailable]);

  useEffect(() => {
    server.setHandler("bitcoin.getXPub", ({ accountId }) => {
      return bitcoinFamilyAccountGetXPubLogic({ manifest, accounts, tracking }, accountId);
    });
  }, [accounts, manifest, server, tracking]);

  useEffect(() => {
    if (!uiExchangeStart) {
      return;
    }

    server.setHandler("exchange.start", ({ exchangeType }) => {
      return startExchangeLogic(
        { manifest, accounts, tracking },
        exchangeType,
        exchangeType =>
          new Promise((resolve, reject) => {
            let done = false;
            return uiExchangeStart({
              exchangeType,
              onSuccess: (nonce: string) => {
                if (done) return;
                done = true;
                tracking.startExchangeSuccess(manifest);
                resolve(nonce);
              },
              onCancel: error => {
                if (done) return;
                done = true;
                tracking.completeExchangeFail(manifest);
                reject(error);
              },
            });
          }),
      );
    });
  }, [uiExchangeStart, accounts, manifest, server, tracking]);

  useEffect(() => {
    if (!uiExchangeComplete) {
      return;
    }

    server.setHandler("exchange.complete", params => {
      // retrofit of the exchange params to fit the old platform spec
      const request: CompleteExchangeRequest = {
        provider: params.provider,
        fromAccountId: params.fromAccountId,
        toAccountId: params.exchangeType === "SWAP" ? params.toAccountId : undefined,
        transaction: params.transaction,
        binaryPayload: params.binaryPayload.toString("hex"),
        signature: params.signature.toString("hex"),
        feesStrategy: params.feeStrategy,
        exchangeType: ExchangeType[params.exchangeType],
        swapId: params.exchangeType === "SWAP" ? params.swapId : undefined,
        rate: params.exchangeType === "SWAP" ? params.rate : undefined,
        tokenCurrency: params.exchangeType !== "SELL" ? params.tokenCurrency : undefined,
      };

      return completeExchangeLogic(
        { manifest, accounts, tracking },
        request,
        request =>
          new Promise((resolve, reject) => {
            let done = false;
            return uiExchangeComplete({
              exchangeParams: request,
              onSuccess: (hash: string) => {
                if (done) return;
                done = true;
                tracking.completeExchangeSuccess(manifest);
                resolve(hash);
              },
              onCancel: error => {
                if (done) return;
                done = true;
                tracking.completeExchangeFail(manifest);
                reject(error);
              },
            });
          }),
      );
    });
  }, [uiExchangeComplete, accounts, manifest, server, tracking]);

  // The session receives messages once every handler above is registered, and once the hooks the
  // host calls after this one (e.g. `useDappLogic` and its websocket) have run their effects for
  // this session: the microtask runs after every effect of the current commit.
  useEffect(() => {
    let isCurrent = true;
    queueMicrotask(() => {
      if (isCurrent) bridgeSession.activate();
    });
    return () => {
      isCurrent = false;
    };
  }, [bridgeSession, server]);

  return {
    widgetLoaded: widgetLoaded,
    onLoad,
    onReload,
    onLoadError,
    server,
  };
}

export enum ExchangeType {
  SWAP = 0x00,
  SELL = 0x01,
  FUND = 0x02,
  SWAP_NG = 0x03,
  SELL_NG = 0x04,
  FUND_NG = 0x05,
}

export interface Categories {
  categories: string[];
  manifestsByCategories: Map<string, AppManifest[]>;
  selected: string;
  setSelected: (val: string) => void;
  reset: () => void;
}

/** e.g. "all", "restaking", "services", etc */
export type CategoryId = Categories["selected"];

export function useCategories(manifests, initialCategory?: CategoryId | null): Categories {
  const [selected, setSelected] = useState(initialCategory || DISCOVER_INITIAL_CATEGORY);

  const reset = useCallback(() => {
    setSelected(DISCOVER_INITIAL_CATEGORY);
  }, []);

  const manifestsByCategories = useMemo(() => {
    const res = manifests.reduce(
      (res, manifest) => {
        manifest.categories.forEach(category => {
          const list = res.has(category) ? [...res.get(category), manifest] : [manifest];
          res.set(category, list);
        });

        return res;
      },
      new Map().set("all", manifests),
    );

    return res;
  }, [manifests]);

  const categories = useMemo(() => [...manifestsByCategories.keys()], [manifestsByCategories]);

  return useMemo(
    () => ({
      categories,
      manifestsByCategories,
      selected,
      setSelected,
      reset,
    }),
    [categories, manifestsByCategories, selected, reset],
  );
}

export type RecentlyUsedDB = StateDB<DiscoverDB, DiscoverDB["recentlyUsed"]>;
export type CacheBustedLiveAppsdDB = StateDB<DiscoverDB, DiscoverDB["cacheBustedLiveApps"]>;
export type LocalLiveAppDB = StateDB<DiscoverDB, DiscoverDB["localLiveApp"]>;
export type CurrentAccountHistDB = StateDB<DiscoverDB, DiscoverDB["currentAccountHist"]>;
export type SetCurrentAccountHistDb = CurrentAccountHistDB[1];

export interface LocalLiveApp {
  state: LiveAppManifest[];
  addLocalManifest: (LiveAppManifest) => void;
  removeLocalManifestById: (string) => void;
  getLocalLiveAppManifestById: (string) => LiveAppManifest | undefined;
}

export function useLocalLiveApp([LocalLiveAppDb, setState]: LocalLiveAppDB): LocalLiveApp {
  useEffect(() => {
    if (LocalLiveAppDb === undefined) {
      setState(discoverDB => {
        return { ...discoverDB, localLiveApp: INITIAL_PLATFORM_STATE.localLiveApp };
      });
    }
  }, [LocalLiveAppDb, setState]);

  const addLocalManifest = useCallback(
    (newLocalManifest: LiveAppManifest) => {
      setState(discoverDB => {
        const newLocalLiveAppList = discoverDB.localLiveApp?.filter(
          manifest => manifest.id !== newLocalManifest.id,
        );

        newLocalLiveAppList.push(newLocalManifest);
        return { ...discoverDB, localLiveApp: newLocalLiveAppList };
      });
    },
    [setState],
  );

  const removeLocalManifestById = useCallback(
    (manifestId: string) => {
      setState(discoverDB => {
        const newLocalLiveAppList = discoverDB.localLiveApp.filter(
          manifest => manifest.id !== manifestId,
        );

        return { ...discoverDB, localLiveApp: newLocalLiveAppList };
      });
    },
    [setState],
  );

  const getLocalLiveAppManifestById = useCallback(
    (manifestId: string): LiveAppManifest | undefined => {
      return LocalLiveAppDb.find(manifest => manifest.id === manifestId);
    },
    [LocalLiveAppDb],
  );

  return {
    state: LocalLiveAppDb,
    addLocalManifest,
    removeLocalManifestById,
    getLocalLiveAppManifestById,
  };
}

export interface RecentlyUsed {
  data: RecentlyUsedManifest[];
  append: (manifest: AppManifest) => void;
  clear: () => void;
}

export type RecentlyUsedManifest = AppManifest & { usedAt: UsedAt };
export type UsedAt = {
  unit?: Intl.RelativeTimeFormatUnit;
  diff: number;
};

function calculateTimeDiff(usedAt: string): UsedAt {
  const start = new Date();
  const end = new Date(usedAt);
  const interval = intervalToDuration({ start, end });
  const units: Intl.RelativeTimeFormatUnit[] = [
    "years",
    "months",
    "weeks",
    "days",
    "hours",
    "minutes",
    "seconds",
  ];
  let timeDiff: UsedAt = { unit: undefined, diff: 0 };

  for (const unit of units) {
    if (interval[unit] > 0) {
      timeDiff = { unit, diff: interval[unit] };
      break;
    }
  }

  return timeDiff;
}
export function useCacheBustedLiveApps([cacheBustedLiveAppsDb, setState]: CacheBustedLiveAppsdDB) {
  const getLatest = useCallback(
    (manifestId: string) => {
      return cacheBustedLiveAppsDb?.[manifestId];
    },
    [cacheBustedLiveAppsDb],
  );
  const edit = useCallback(
    (manifestId: string, cacheBustingId: number) => {
      setState(state => ({
        ...state,
        cacheBustedLiveApps: {
          ...state.cacheBustedLiveApps,
          [manifestId]: cacheBustingId,
          init: 1,
        },
      }));
    },
    [setState],
  );
  return { getLatest, edit };
}

export function useRecentlyUsed(
  manifests: AppManifest[],
  [recentlyUsedManifestsDb, setState]: RecentlyUsedDB,
): RecentlyUsed {
  const data = useMemo(
    () =>
      recentlyUsedManifestsDb
        .map(recentlyUsed => {
          const res = manifests.find(manifest => manifest.id === recentlyUsed.id);
          return res
            ? {
                ...res,
                usedAt: calculateTimeDiff(recentlyUsed.usedAt),
              }
            : undefined;
        })
        .filter((manifest): manifest is RecentlyUsedManifest => manifest !== undefined),
    [recentlyUsedManifestsDb, manifests],
  );
  const append = useCallback(
    (manifest: AppManifest) => {
      setState(state => {
        const index = state.recentlyUsed.findIndex(({ id }) => id === manifest.id);

        // Manifest already in first position
        if (index === 0) {
          return {
            ...state,
            recentlyUsed: [
              { ...state.recentlyUsed[0], usedAt: new Date().toISOString() },
              ...state.recentlyUsed.slice(1),
            ],
          };
        }

        // Manifest present we move it to the first position
        // No need to check for MAX_LENGTH as we only move it
        if (index !== -1) {
          return {
            ...state,
            recentlyUsed: [
              { id: manifest.id, usedAt: new Date().toISOString() },
              ...state.recentlyUsed.slice(0, index),
              ...state.recentlyUsed.slice(index + 1),
            ],
          };
        }

        // Manifest not preset we simply append and check for the length
        return {
          ...state,
          recentlyUsed:
            state.recentlyUsed.length >= MAX_RECENTLY_USED_LENGTH
              ? [
                  { id: manifest.id, usedAt: new Date().toISOString() },
                  ...state.recentlyUsed.slice(0, -1),
                ]
              : [{ id: manifest.id, usedAt: new Date().toISOString() }, ...state.recentlyUsed],
        };
      });
    },
    [setState],
  );

  const clear = useCallback(() => {
    setState(state => ({ ...state, recentlyUsed: [] }));
  }, [setState]);

  return { data, append, clear };
}

export interface DisclaimerRaw {
  onConfirm: (manifest: AppManifest, isChecked: boolean) => void;
  onSelect: (manifest: AppManifest) => void;
}

interface DisclaimerUiHook {
  prompt: (
    manifest: AppManifest,
    onContinue: (manifest: AppManifest, isChecked: boolean) => void,
  ) => void;
  dismiss: () => void;
  openApp: (manifest: AppManifest) => void;
  close: () => void;
}

export function useDisclaimerRaw({
  isReadOnly = false,
  isDismissed,
  uiHook,
  appendRecentlyUsed,
}: {
  // used only on mobile for now
  isReadOnly?: boolean;
  isDismissed: boolean;
  appendRecentlyUsed: (manifest: AppManifest) => void;
  uiHook: DisclaimerUiHook;
}): DisclaimerRaw {
  const onConfirm = useCallback(
    (manifest: AppManifest, isChecked: boolean) => {
      if (!manifest) return;

      if (isChecked) {
        uiHook.dismiss();
      }

      uiHook.close();
      appendRecentlyUsed(manifest);
      uiHook.openApp(manifest);
    },
    [uiHook, appendRecentlyUsed],
  );

  const onSelect = useCallback(
    (manifest: AppManifest) => {
      if (manifest.branch === "soon") {
        return;
      }

      if (!isDismissed && !isReadOnly && manifest.author !== "ledger") {
        uiHook.prompt(manifest, onConfirm);
      } else {
        appendRecentlyUsed(manifest);
        uiHook.openApp(manifest);
      }
    },
    [isReadOnly, isDismissed, uiHook, appendRecentlyUsed, onConfirm],
  );

  return {
    onSelect,
    onConfirm,
  };
}
