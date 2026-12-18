import { AccountDataNotServedError } from "@domain/api-account-data";
import type { AccountUUID } from "@domain/entity-account";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import type { AccountReceive } from "@domain/entity-account-receive";
import { currencyIdFromNetwork } from "@domain/entity-network";
import {
  createAccountLock,
  createMemoryAccountStores,
  isLocalOnlyNetwork,
  toModuleAccountDescriptor,
  type AccountStoresOf,
} from "@features/platform-coin-modules";
import {
  createMemoryHistoryStore,
  createMemoryStateStore,
  type A4Options,
  type AccountContext,
  type AccountData,
  type AccountModuleApi,
} from "@ledgerhq/account-module-framework";
import {
  createSingleAddressAccountModule,
  type SingleAddressCoinModule,
} from "@ledgerhq/account-module-single-address";
import {
  createUtxoAccountModule,
  reservationOf,
  type UtxoCoinModuleApi,
} from "@ledgerhq/account-module-utxo";
import { isNotSupportedStub } from "@ledgerhq/coin-module-framework/api/index";
import type { Context, CurrencyConfig } from "@ledgerhq/coin-module-framework/config";
import type {
  AccountDataWithSecrets,
  AccountModuleBinding,
  AccountModuleHost,
} from "./accountModuleHost";

export type CustomAccountModuleEntry = {
  readonly module: AccountModuleApi;
  readonly supportsUtxo?: boolean;
  readonly getShieldedAddress?: AccountModuleBinding["getShieldedAddress"];
  readonly servesStaking?: boolean;
};

/** What the wallet knows of a single-address currency: its coin module and the family's tuning of it. */
export type SingleAddressFamily = {
  readonly coinModule: SingleAddressCoinModule;
  /** The coin module as the family exports it, before any wrapping: what it really implements. */
  readonly rawCoinModule: object;
  readonly pageSize?: number;
  readonly balanceOptions?: Record<string, unknown>;
  readonly partitionsNativeBalance?: boolean;
  readonly usesStakingPositions?: boolean;
  /** The wallet adds to the staking the coin module reads, so the module leaves staking to it. */
  readonly enrichesStaking?: boolean;
  readonly resolveTokenId?: AccountModuleBinding["resolveTokenId"];
  readonly signTransaction?: AccountModuleBinding["signTransaction"];
};

/** What only the wallet holds: its currencies, coin modules, configuration and address rules. */
export type AccountModuleHostPorts = {
  servesSingleAddress(currencyId: string): boolean;
  loadSingleAddressFamily(
    currencyId: string,
    needs: { familySigner: boolean },
  ): Promise<SingleAddressFamily | undefined>;
  loadsUtxoCoinModule(currencyId: string): boolean;
  loadUtxoCoinModule(currencyId: string): Promise<UtxoCoinModuleApi | undefined>;
  a4Of(currencyId: string): A4Options | undefined;
  contextOf(currencyId: string): Context<CurrencyConfig>;
  derivationOf(descriptor: AccountDescriptor): { derivationMode: string; index: number };
  addressOf(currencyId: string, key: string): Promise<string>;
  keyIsReceiveAddress(descriptor: AccountDescriptor): boolean;
  withReceiveMemo(currencyId: string, receive: AccountReceive): AccountReceive;
  receiveFromDescriptor(descriptor: AccountDescriptor): AccountReceive | undefined;
  operationsPageSizeOf(currencyId: string): number | undefined;
  usesMockData(): boolean;
};

export type AccountModuleHostOptions = {
  ports: AccountModuleHostPorts;
  /** Off until the source lists pending operations: FullSync answers the operations of an address-based account meanwhile. */
  servesOperations?: boolean;
  /** UTXO coin modules keyed by currency id (e.g. `"bitcoin"`), in place of the ones the ports load. */
  utxoCoinModules?: Record<string, UtxoCoinModuleApi>;
  /** The only way a local-only network (shielded, e.g. Zcash) is served. */
  customAccountModules?: Record<string, CustomAccountModuleEntry>;
  /** In-memory per-account secrets, never written to the account stores; a local-only account without them is not served. */
  secretsOf?: (accountUUID: AccountUUID) => Record<string, unknown> | undefined;
  /** The state and history of each account; in memory when absent. */
  storesOf?: AccountStoresOf;
  isEnabled?: () => boolean;
  blacklistedTokenIds?: () => readonly string[];
  /** The signing of a currency's sends, in place of its family signer; the only one of UTXO and custom accounts. */
  signerOf?: (currencyId: string) => AccountModuleBinding["signTransaction"];
};

/** The UTXO coin module reads its network from its config, which the currency config does not carry: it is the currency id unless configured. */
function withUtxoNetwork(context: AccountContext, currencyId: string): AccountContext {
  return {
    ...context,
    config: async (id?: string) => ({ network: id ?? currencyId, ...(await context.config(id)) }),
  } as AccountContext;
}

type AccountStatusCapability = {
  getAccountStatus(
    context: Context<CurrencyConfig>,
    key: string,
    options?: { blacklistedTokenIds?: readonly string[] },
  ): Promise<{ activated?: boolean; used?: boolean }>;
};

const hasAccountStatus = (api: object): api is AccountStatusCapability =>
  "getAccountStatus" in api &&
  typeof api.getAccountStatus === "function" &&
  !isNotSupportedStub(api.getAccountStatus);

const servesStakesOf = (api: object): boolean =>
  "getStakes" in api && typeof api.getStakes === "function" && !isNotSupportedStub(api.getStakes);

const readsBalanceOf = (api: object): boolean =>
  "getBalance" in api &&
  typeof api.getBalance === "function" &&
  !isNotSupportedStub(api.getBalance);

const MAX_STAKES_PAGES = 20;

/** The coin module's stakes read, one listing at a time: a listing longer than `MAX_STAKES_PAGES`, or whose cursors cycle, is left to the next source. */
function withStakesGuard(coinModule: SingleAddressCoinModule): SingleAddressCoinModule {
  if (!coinModule.getStakes) return coinModule;
  const getStakes = coinModule.getStakes.bind(coinModule);
  let pagesRead = 0;
  let followed = new Set<string>();
  return {
    ...coinModule,
    getStakes: async (context, address, options) => {
      if (!options?.cursor) {
        pagesRead = 0;
        followed = new Set();
      }
      pagesRead += 1;
      if (pagesRead > MAX_STAKES_PAGES) {
        throw new AccountDataNotServedError(
          `Staking pagination exceeded ${MAX_STAKES_PAGES} pages`,
        );
      }
      const page = await getStakes(context, address, options);
      if (page.next && (page.next === options?.cursor || followed.has(page.next))) {
        throw new AccountDataNotServedError("Staking pagination cursor did not advance");
      }
      if (page.next) followed.add(page.next);
      return page;
    },
  };
}

/** The coin module's operations read, never asked for more than the family's page size. */
function withPageSize(
  coinModule: SingleAddressCoinModule,
  pageSize: number,
): SingleAddressCoinModule {
  return {
    ...coinModule,
    listOperations: (context, address, options) =>
      coinModule.listOperations(context, address, {
        ...options,
        limit: Math.min(options?.limit ?? pageSize, pageSize),
      }),
  };
}

/**
 * The account modules of the wallet's currencies, bound to each account's stores. One host per
 * app: the account data source and the legacy bridge read and write through the same stores, under
 * the same lock.
 */
export function createAccountModuleHost(options: AccountModuleHostOptions): AccountModuleHost {
  const { ports } = options;
  const utxoModules = options.utxoCoinModules ?? {};
  const utxoCurrencies = new Set(Object.keys(utxoModules));
  const customModules = options.customAccountModules ?? {};
  const customCurrencies = new Set(Object.keys(customModules));
  const storesOf = options.storesOf ?? createMemoryAccountStores();
  const bindingCache = new Map<string, Promise<AccountModuleBinding | undefined>>();

  const a4Of = (currencyId: string) => {
    const a4 = ports.a4Of(currencyId);
    return a4 ? { a4 } : {};
  };

  const isSingleAddressSupported = (currencyId: string): boolean =>
    !isLocalOnlyNetwork(currencyId) && ports.servesSingleAddress(currencyId);

  const hasUtxoModule = (currencyId: string): boolean =>
    (utxoCurrencies.has(currencyId) || ports.loadsUtxoCoinModule(currencyId)) &&
    !isLocalOnlyNetwork(currencyId);
  const hasModuleOf = (currencyId: string): boolean =>
    customCurrencies.has(currencyId) ||
    hasUtxoModule(currencyId) ||
    isSingleAddressSupported(currencyId);
  const moduleDerivesItsAddresses = (currencyId: string): boolean =>
    customCurrencies.has(currencyId) || hasUtxoModule(currencyId);

  const isEnabled = () => options.isEnabled?.() ?? true;
  const isCustom = (currencyId: string): boolean => isEnabled() && customCurrencies.has(currencyId);
  const isUtxo = (currencyId: string): boolean => isEnabled() && hasUtxoModule(currencyId);

  const isServed = (currencyId: string): boolean =>
    isCustom(currencyId) || isUtxo(currencyId) || isSingleAddressSupported(currencyId);

  const derivesItsAddresses = (currencyId: string): boolean =>
    isCustom(currencyId) || isUtxo(currencyId);

  const derivationOf = (descriptor: AccountDescriptor) => {
    try {
      return ports.derivationOf(descriptor);
    } catch (cause) {
      return { cause };
    }
  };

  /** The module descriptor of an account whose module derives its addresses: derivation mode and index from the descriptor path. */
  const derivingModuleDescriptorOf = (currencyId: string, descriptor: AccountDescriptor) => {
    const derivation = derivationOf(descriptor);
    if ("cause" in derivation) {
      throw new AccountDataNotServedError(
        `No derivation mode of ${currencyId} for the descriptor`,
        { cause: derivation.cause },
      );
    }
    return toModuleAccountDescriptor(
      currencyId,
      { key: descriptor.key, path: descriptor.path },
      derivation,
    );
  };

  /** The module descriptor of a single-address account, read at its address whatever derivation mode its path maps to. */
  const singleAddressModuleDescriptorOf = async (
    currencyId: string,
    descriptor: AccountDescriptor,
  ) => {
    let address: string;
    try {
      address = await ports.addressOf(currencyId, descriptor.key);
    } catch (cause) {
      throw new AccountDataNotServedError(`No ${currencyId} address for the descriptor key`, {
        cause,
      });
    }
    const derivation = derivationOf(descriptor);
    return toModuleAccountDescriptor(
      currencyId,
      { key: address, path: descriptor.path },
      "cause" in derivation ? undefined : derivation,
    );
  };

  const signingOf = (
    currencyId: string,
    fallback?: AccountModuleBinding["signTransaction"],
  ): Pick<AccountModuleBinding, "signTransaction"> => {
    const signTransaction = options.signerOf?.(currencyId) ?? fallback;
    return signTransaction ? { signTransaction } : {};
  };

  const storedAccountData = (accountUUID: AccountUUID) => {
    const stores = storesOf(accountUUID);
    return { state: stores.state, history: stores.history };
  };

  const buildCustomBinding = (
    currencyId: string,
    context: AccountContext,
  ): AccountModuleBinding => {
    const custom = customModules[currencyId];
    return {
      module: custom.module,
      context,
      ...(custom.getShieldedAddress ? { getShieldedAddress: custom.getShieldedAddress } : {}),
      ...(custom.servesStaking ? { servesStaking: true } : {}),
      ...signingOf(currencyId),
      accountDataOf: async (accountUUID, descriptor): Promise<AccountDataWithSecrets> => {
        const secrets = options.secretsOf?.(accountUUID);
        if (isLocalOnlyNetwork(currencyId) && !secrets) {
          throw new AccountDataNotServedError(`No local secrets for the ${currencyId} account`);
        }
        return {
          descriptor: derivingModuleDescriptorOf(currencyId, descriptor),
          ...storedAccountData(accountUUID),
          ...(secrets ? { secrets } : {}),
        };
      },
    };
  };

  const loadUtxoCoinModule = async (currencyId: string): Promise<UtxoCoinModuleApi> => {
    const coinModule = utxoModules[currencyId] ?? (await ports.loadUtxoCoinModule(currencyId));
    if (!coinModule) {
      throw new AccountDataNotServedError(`No UTXO coin module for ${currencyId}`);
    }
    return coinModule;
  };

  const buildUtxoBinding = async (
    currencyId: string,
    context: AccountContext,
  ): Promise<AccountModuleBinding> => ({
    module: createUtxoAccountModule(
      await loadUtxoCoinModule(currencyId),
      a4Of(currencyId),
    ) as unknown as AccountModuleApi,
    context: withUtxoNetwork(context, currencyId),
    accountDataOf: async (accountUUID, descriptor): Promise<AccountData> => ({
      descriptor: derivingModuleDescriptorOf(currencyId, descriptor),
      ...storedAccountData(accountUUID),
    }),
    ...signingOf(currencyId),
    releaseReservation: async (account, crafted) => {
      const reservation = reservationOf(crafted.operation, crafted.transaction, Date.now());
      if (reservation) await account.history.remove([reservation.id]);
    },
  });

  const buildSingleAddressBinding = async (
    currencyId: string,
    context: AccountContext,
  ): Promise<AccountModuleBinding | undefined> => {
    const family = await ports.loadSingleAddressFamily(currencyId, {
      familySigner: !options.signerOf?.(currencyId),
    });
    if (!family) return undefined;
    const { rawCoinModule, pageSize } = family;
    const servesStaking = !family.enrichesStaking && servesStakesOf(rawCoinModule);
    const pagedCoinModule =
      pageSize === undefined ? family.coinModule : withPageSize(family.coinModule, pageSize);
    const createModule = () =>
      createSingleAddressAccountModule(withStakesGuard(pagedCoinModule), {
        includeStakes: servesStaking,
        ...a4Of(currencyId),
        ...(family.balanceOptions ? { balanceOptions: family.balanceOptions } : {}),
      }) as unknown as AccountModuleApi;
    const statusApi = hasAccountStatus(rawCoinModule) ? rawCoinModule : undefined;
    const { resolveTokenId } = family;

    return {
      module: createModule(),
      context,
      partitionsNativeBalance: family.partitionsNativeBalance === true,
      servesBalance: readsBalanceOf(rawCoinModule) && !family.usesStakingPositions,
      servesStaking,
      ...signingOf(currencyId, family.signTransaction),
      ...(statusApi
        ? {
            getAccountStatus: (key, signal) =>
              statusApi.getAccountStatus(
                (signal ? { ...context, signal } : context) as unknown as Context<CurrencyConfig>,
                key,
                { blacklistedTokenIds: options.blacklistedTokenIds?.() },
              ),
          }
        : {}),
      accountDataOf: async (accountUUID, descriptor): Promise<AccountData> => ({
        descriptor: await singleAddressModuleDescriptorOf(currencyId, descriptor),
        ...storedAccountData(accountUUID),
      }),
      readAlone: async (_accountUUID, descriptor) => ({
        module: createModule(),
        account: {
          descriptor: await singleAddressModuleDescriptorOf(currencyId, descriptor),
          state: createMemoryStateStore(),
          history: createMemoryHistoryStore(),
        },
      }),
      ...(resolveTokenId ? { resolveTokenId } : {}),
    };
  };

  const buildBinding = (currencyId: string): Promise<AccountModuleBinding | undefined> => {
    const context = ports.contextOf(currencyId) as unknown as AccountContext;
    if (customCurrencies.has(currencyId))
      return Promise.resolve(buildCustomBinding(currencyId, context));
    if (hasUtxoModule(currencyId)) return buildUtxoBinding(currencyId, context);
    return buildSingleAddressBinding(currencyId, context);
  };

  return {
    lock: createAccountLock(),
    storesOf,
    isCurrencySupported: currencyId => !ports.usesMockData() && isServed(currencyId),
    supportsUtxo: currencyId =>
      isUtxo(currencyId) ||
      (isCustom(currencyId) && customModules[currencyId]?.supportsUtxo === true),
    servesOperations: descriptor => {
      const currencyId = currencyIdFromNetwork(descriptor.network);
      if (derivesItsAddresses(currencyId)) return true;
      if (!options.servesOperations) return false;
      return ports.operationsPageSizeOf(currencyId) !== undefined;
    },
    servesReceive: descriptor => {
      const currencyId = currencyIdFromNetwork(descriptor.network);
      if (derivesItsAddresses(currencyId)) return true;
      try {
        return ports.keyIsReceiveAddress(descriptor);
      } catch {
        return false;
      }
    },
    withReceiveMemo: ports.withReceiveMemo,
    receiveFromDescriptor: descriptor =>
      derivesItsAddresses(currencyIdFromNetwork(descriptor.network))
        ? undefined
        : ports.receiveFromDescriptor(descriptor),
    blacklistedTokenIds: options.blacklistedTokenIds,
    getAccountModule: async currencyId => {
      if (!hasModuleOf(currencyId)) return undefined;
      const cacheKey = `${moduleDerivesItsAddresses(currencyId)}:${currencyId}`;
      let cached = bindingCache.get(cacheKey);
      if (!cached) {
        cached = buildBinding(currencyId).catch(error => {
          bindingCache.delete(cacheKey);
          throw error;
        });
        bindingCache.set(cacheKey, cached);
      }
      return cached;
    },
  };
}
