import { AccountDataNotServedError } from "@domain/api-account-data";
import { SignatureRefusedError } from "@domain/api-account-transaction";
import type { AccountUUID } from "@domain/entity-account";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import { AccountReceiveSchema, type AccountReceive } from "@domain/entity-account-receive";
import { getCryptoCurrencyById, type CryptoCurrency } from "@domain/entity-currency-crypto";
import { currencyIdFromNetwork } from "@domain/entity-network";
import type {
  AccountDataWithSecrets,
  AccountModuleBinding,
  AccountModuleHost,
} from "@features/platform-account-source-coin-module";
import {
  createAccountLock,
  createMemoryAccountStores,
  isLocalOnlyNetwork,
  type AccountStoresOf,
  toModuleAccountDescriptor,
} from "@features/platform-coin-modules";
import {
  createMemoryHistoryStore,
  createMemoryStateStore,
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
import {
  isNotSupportedStub,
  withDefaults,
  withLogging,
} from "@ledgerhq/coin-module-framework/api/index";
import type { Context, CurrencyConfig } from "@ledgerhq/coin-module-framework/config";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";
import type { DerivationMode } from "@ledgerhq/types-live";
import { log } from "@ledgerhq/logs";
import {
  addressFromKey,
  keyIsReceiveAddress,
  toLegacyAccount,
} from "../../account/accountDescriptor";
import { withMemo } from "../../account/receiveMemo";
import { usesMockBridges } from "../../bridge/mockMode";
import {
  DEFAULT_PAGE_SIZE_BY_FAMILY,
  resolveOperationHistoryBound,
} from "../../bridge/generic-coin-framework/operationHistoryBound";
import { sendFeatures } from "../../bridge/descriptor/send/features";
import type { LegacySigner } from "../../bridge/generic-coin-framework/types";
import {
  loadBridgeApiForFamily,
  loadLocalApiForFamily,
  loadSignerForFamily,
  localApiServesAccountData,
} from "../../coin-modules/registry";
import { getCurrencyConfiguration } from "../../config";

/** The receive of an account whose key is its receive address, which the device shows at the descriptor path: read from the descriptor, with no network. */
function receiveFromDescriptor(descriptor: AccountDescriptor): AccountReceive | undefined {
  if (!keyIsReceiveAddress(descriptor)) return undefined;
  const { key, path, network } = descriptor;
  return withMemo(
    getCryptoCurrencyById(currencyIdFromNetwork(network)),
    AccountReceiveSchema.parse({
      address: key,
      verification: { type: "address", path, address: key },
    }),
  );
}

/** The page size the generic bridge sends the currency's coin module, `undefined` when the module takes no `limit`. */
export function pageSizeOf({ id, family }: CryptoCurrency): number | undefined {
  const familyPageSize = DEFAULT_PAGE_SIZE_BY_FAMILY[family];
  if (familyPageSize === undefined) return undefined;
  return resolveOperationHistoryBound(id, family).pageSize ?? familyPageSize;
}

export type CustomAccountModuleEntry = {
  readonly module: AccountModuleApi;
  readonly supportsUtxo?: boolean;
  readonly getShieldedAddress?: AccountModuleBinding["getShieldedAddress"];
  readonly servesStaking?: boolean;
};

export type AccountModuleHostOptions = {
  /** Off until the source lists pending operations: FullSync answers the operations of an address-based account meanwhile. */
  servesOperations?: boolean;
  /** UTXO coin modules keyed by currency id (e.g. `"bitcoin"`). */
  utxoCoinModules?: Record<string, UtxoCoinModuleApi>;
  /** The only way a local-only network (shielded, e.g. Zcash) is served. */
  customAccountModules?: Record<string, CustomAccountModuleEntry>;
  /** In-memory per-account secrets, never written to the account stores; a local-only account without them is not served. */
  secretsOf?: (accountUUID: AccountUUID) => Record<string, unknown> | undefined;
  /** The state and history of each account; in memory when absent. */
  storesOf?: AccountStoresOf;
  isEnabled?: () => boolean;
  blacklistedTokenIds?: () => readonly string[];
  createSingleAddressCoinModule?: (currencyId: string) => SingleAddressCoinModule;
  getContext?: (currencyId: string) => Context<CurrencyConfig>;
  /** The signing of a currency's sends, in place of its family signer; the only one of UTXO and custom accounts. */
  signerOf?: (currencyId: string) => AccountModuleBinding["signTransaction"];
};

function defaultConfigurationOf(currencyId: string): Promise<CurrencyConfig> {
  try {
    return Promise.resolve(getCurrencyConfiguration(currencyId));
  } catch (error) {
    return Promise.reject(
      new AccountDataNotServedError(`No configuration for the ${currencyId} account module`, {
        cause: error,
      }),
    );
  }
}

const defaultContextOf = (currencyId: string): Context<CurrencyConfig> => ({
  config: (id?: string) => defaultConfigurationOf(id ?? currencyId),
  logger: (type, message, data) =>
    log(String(type), message === undefined ? undefined : String(message), data),
});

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

/**
 * Signs with the family signer the generic bridge uses, over the legacy device id of the session.
 * Absent for a family that tunes what the device signs (`getDeviceSignOptions`,
 * `applyDeviceSignResult`): those sends stay with FullSync.
 */
async function familySignerOf(
  currency: CryptoCurrency,
  bridgeApi: BridgeApi,
): Promise<AccountModuleBinding["signTransaction"]> {
  if (bridgeApi.getDeviceSignOptions || bridgeApi.applyDeviceSignResult) return undefined;
  const signer = await loadSignerForFamily(currency.family);
  if (!signer) return undefined;
  return async (device, account, crafted) => {
    const { derivationPath, derivationMode } = account.descriptor;
    const { publicKey } = await signer.getAddress(device.compatDeviceId, {
      currency,
      path: derivationPath,
      derivationMode: derivationMode as DerivationMode,
    });
    const signature = await signer
      .context(device.compatDeviceId, legacy =>
        (legacy as LegacySigner).signTransaction(derivationPath, crafted.transaction),
      )
      .catch((error: unknown) => {
        if (!sendFeatures.isUserRefusedTransactionError(currency, error)) throw error;
        throw new SignatureRefusedError(String(error), { cause: error });
      });
    return { signatures: [signature], pubkey: publicKey };
  };
}

async function loadBridgeApi(currency: CryptoCurrency): Promise<BridgeApi> {
  const bridgeApi = await loadBridgeApiForFamily(currency.family);
  return typeof bridgeApi === "function" ? bridgeApi(currency) : (bridgeApi ?? {});
}

function derivationOf(descriptor: AccountDescriptor) {
  try {
    const { derivationMode, index } = toLegacyAccount(descriptor);
    return { derivationMode, index };
  } catch (cause) {
    return { cause };
  }
}

/** The module descriptor of an account whose module derives its addresses: derivation mode and index from the descriptor path. */
function derivingModuleDescriptorOf(currencyId: string, descriptor: AccountDescriptor) {
  const derivation = derivationOf(descriptor);
  if ("cause" in derivation) {
    throw new AccountDataNotServedError(`No derivation mode of ${currencyId} for the descriptor`, {
      cause: derivation.cause,
    });
  }
  return toModuleAccountDescriptor(
    currencyId,
    { key: descriptor.key, path: descriptor.path },
    derivation,
  );
}

/** The module descriptor of a single-address account, read at `address` whatever derivation mode its path maps to. */
function singleAddressModuleDescriptorOf(
  currencyId: string,
  descriptor: AccountDescriptor,
  address: string,
) {
  const derivation = derivationOf(descriptor);
  return toModuleAccountDescriptor(
    currencyId,
    { key: address, path: descriptor.path },
    "cause" in derivation ? undefined : derivation,
  );
}

async function addressOf(currencyId: string, key: string): Promise<string> {
  try {
    return await addressFromKey(currencyId, key);
  } catch (cause) {
    throw new AccountDataNotServedError(`No ${currencyId} address for the descriptor key`, {
      cause,
    });
  }
}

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
 * Builds the `AccountModuleHost` of `@features/platform-account-source-coin-module`, dynamically
 * resolving local coin modules from `coin-modules/registry` and wrapping them in `AccountModuleApi`.
 */
export function createAccountModuleHost(options: AccountModuleHostOptions = {}): AccountModuleHost {
  const utxoModules = options.utxoCoinModules ?? {};
  const utxoCurrencies = new Set(Object.keys(utxoModules));
  const customModules = options.customAccountModules ?? {};
  const customCurrencies = new Set(Object.keys(customModules));
  const storesOf = options.storesOf ?? createMemoryAccountStores();
  const bindingCache = new Map<string, Promise<AccountModuleBinding | undefined>>();

  const isSingleAddressSupported = (currencyId: string): boolean => {
    if (isLocalOnlyNetwork(currencyId)) return false;
    try {
      return localApiServesAccountData(getCryptoCurrencyById(currencyId));
    } catch {
      return false;
    }
  };

  const isEnabled = () => options.isEnabled?.() ?? true;
  const isCustom = (currencyId: string): boolean => isEnabled() && customCurrencies.has(currencyId);
  const isUtxo = (currencyId: string): boolean =>
    isEnabled() && utxoCurrencies.has(currencyId) && !isLocalOnlyNetwork(currencyId);

  const isServed = (currencyId: string): boolean =>
    isCustom(currencyId) || isUtxo(currencyId) || isSingleAddressSupported(currencyId);

  const derivesItsAddresses = (currencyId: string): boolean =>
    isCustom(currencyId) || isUtxo(currencyId);

  const signingOf = (
    currencyId: string,
    fallback?: AccountModuleBinding["signTransaction"],
  ): Pick<AccountModuleBinding, "signTransaction"> => {
    const signTransaction = options.signerOf?.(currencyId) ?? fallback;
    return signTransaction ? { signTransaction } : {};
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
        const stores = storesOf(accountUUID);
        return {
          descriptor: derivingModuleDescriptorOf(currencyId, descriptor),
          state: stores.state,
          history: stores.history,
          ...(secrets ? { secrets } : {}),
        };
      },
    };
  };

  const buildUtxoBinding = (currencyId: string, context: AccountContext): AccountModuleBinding => ({
    module: createUtxoAccountModule(utxoModules[currencyId]) as unknown as AccountModuleApi,
    context,
    accountDataOf: async (accountUUID, descriptor): Promise<AccountData> => {
      const stores = storesOf(accountUUID);
      return {
        descriptor: derivingModuleDescriptorOf(currencyId, descriptor),
        state: stores.state,
        history: stores.history,
      };
    },
    ...signingOf(currencyId),
    releaseReservation: async (account, crafted) => {
      const reservation = reservationOf(crafted.operation, crafted.transaction, Date.now());
      if (reservation) await account.history.remove([reservation.id]);
    },
  });

  const buildBinding = async (currencyId: string): Promise<AccountModuleBinding | undefined> => {
    const context = (options.getContext?.(currencyId) ??
      defaultContextOf(currencyId)) as unknown as AccountContext;

    if (isCustom(currencyId)) return buildCustomBinding(currencyId, context);
    if (isUtxo(currencyId)) return buildUtxoBinding(currencyId, context);

    const currency = getCryptoCurrencyById(currencyId);
    const bridgeApi = await loadBridgeApi(currency);
    let coinModule: SingleAddressCoinModule;
    let rawLocalApi: object;
    if (options.createSingleAddressCoinModule) {
      coinModule = options.createSingleAddressCoinModule(currencyId);
      rawLocalApi = coinModule;
    } else {
      const createLocalApi = await loadLocalApiForFamily(currency.family);
      const localApi = createLocalApi?.(currency.id);
      if (!localApi) return undefined;
      rawLocalApi = localApi;
      coinModule = withLogging(withDefaults(localApi)) as unknown as SingleAddressCoinModule;
    }
    const pageSize = pageSizeOf(currency);
    const readsBalance =
      "getBalance" in rawLocalApi &&
      typeof rawLocalApi.getBalance === "function" &&
      !isNotSupportedStub(rawLocalApi.getBalance);

    const bridgeEnrichesStaking = Boolean(
      bridgeApi.enrichStakingResources || bridgeApi.getKnownValidatorIds,
    );
    const servesStaking = !bridgeEnrichesStaking && servesStakesOf(rawLocalApi);
    const pagedCoinModule =
      pageSize === undefined ? coinModule : withPageSize(coinModule, pageSize);
    const createModule = () =>
      createSingleAddressAccountModule(withStakesGuard(pagedCoinModule), {
        includeStakes: servesStaking,
        ...(bridgeApi.balanceOptions
          ? { balanceOptions: bridgeApi.balanceOptions as Record<string, unknown> }
          : {}),
      }) as unknown as AccountModuleApi;
    const descriptorOf = async (descriptor: AccountDescriptor) =>
      singleAddressModuleDescriptorOf(
        currencyId,
        descriptor,
        await addressOf(currencyId, descriptor.key),
      );

    const statusApi = hasAccountStatus(rawLocalApi) ? rawLocalApi : undefined;
    const familySigner = options.signerOf?.(currencyId)
      ? undefined
      : await familySignerOf(currency, bridgeApi);

    return {
      module: createModule(),
      context,
      partitionsNativeBalance: bridgeApi.partitionsNativeBalance === true,
      servesBalance: readsBalance && !bridgeApi.usesStakingPositions,
      servesStaking,
      ...signingOf(currencyId, familySigner),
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
      accountDataOf: async (accountUUID, descriptor): Promise<AccountData> => {
        const moduleDescriptor = await descriptorOf(descriptor);
        const stores = storesOf(accountUUID);
        return { descriptor: moduleDescriptor, state: stores.state, history: stores.history };
      },
      readAlone: async (_accountUUID, descriptor) => ({
        module: createModule(),
        account: {
          descriptor: await descriptorOf(descriptor),
          state: createMemoryStateStore(),
          history: createMemoryHistoryStore(),
        },
      }),
      ...(bridgeApi.getTokenFromAsset
        ? {
            resolveTokenId: async asset => (await bridgeApi.getTokenFromAsset?.(asset))?.id,
          }
        : {}),
    };
  };

  return {
    lock: createAccountLock(),
    isCurrencySupported: currencyId => !usesMockBridges() && isServed(currencyId),
    supportsUtxo: currencyId =>
      isUtxo(currencyId) ||
      (isCustom(currencyId) && customModules[currencyId]?.supportsUtxo === true),
    servesOperations: descriptor => {
      const currencyId = currencyIdFromNetwork(descriptor.network);
      if (derivesItsAddresses(currencyId)) return true;
      if (!options.servesOperations) return false;
      try {
        return pageSizeOf(getCryptoCurrencyById(currencyId)) !== undefined;
      } catch {
        return false;
      }
    },
    servesReceive: descriptor => {
      const currencyId = currencyIdFromNetwork(descriptor.network);
      if (derivesItsAddresses(currencyId)) return true;
      try {
        return keyIsReceiveAddress(descriptor);
      } catch {
        return false;
      }
    },
    withReceiveMemo: (currencyId, receive) => withMemo(getCryptoCurrencyById(currencyId), receive),
    receiveFromDescriptor: descriptor =>
      derivesItsAddresses(currencyIdFromNetwork(descriptor.network))
        ? undefined
        : receiveFromDescriptor(descriptor),
    blacklistedTokenIds: options.blacklistedTokenIds,
    getAccountModule: async currencyId => {
      if (!isServed(currencyId)) return undefined;
      const cacheKey = `${derivesItsAddresses(currencyId)}:${currencyId}`;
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
