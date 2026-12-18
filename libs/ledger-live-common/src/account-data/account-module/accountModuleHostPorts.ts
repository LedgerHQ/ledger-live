import { AccountDataNotServedError } from "@domain/api-account-data";
import { SignatureRefusedError } from "@domain/api-account-transaction";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import { AccountReceiveSchema, type AccountReceive } from "@domain/entity-account-receive";
import { getCryptoCurrencyById, type CryptoCurrency } from "@domain/entity-currency-crypto";
import { currencyIdFromNetwork } from "@domain/entity-network";
import type {
  AccountModuleBinding,
  AccountModuleHostPorts,
  SingleAddressFamily,
} from "@features/platform-account-source-coin-module";
import type { SingleAddressCoinModule } from "@ledgerhq/account-module-single-address";
import type { UtxoCoinModuleApi } from "@ledgerhq/account-module-utxo";
import { withDefaults, withLogging } from "@ledgerhq/coin-module-framework/api/index";
import type { Context, CurrencyConfig } from "@ledgerhq/coin-module-framework/config";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";
import { log } from "@ledgerhq/logs";
import {
  addressFromKey,
  keyIsReceiveAddress,
  derivationOfPath,
  toLegacyAccount,
} from "../../account/accountDescriptor";
import { withMemo } from "../../account/receiveMemo";
import { usesMockBridges } from "../../bridge/mockMode";
import {
  DEFAULT_PAGE_SIZE_BY_FAMILY,
  resolveOperationHistoryBound,
} from "../../bridge/generic-coin-framework/operationHistoryBound";
import { a4OptionsOf } from "../../bridge/generic-coin-framework/account-module/a4";
import { isAccountModuleCurrency } from "../../bridge/generic-coin-framework/account-module/config";
import { sendFeatures } from "../../bridge/descriptor/send/features";
import type { LegacySigner } from "../../bridge/generic-coin-framework/types";
import {
  loadBridgeApiForFamily,
  loadLocalApiForFamily,
  loadSignerForFamily,
  loadUtxoCoinModuleForFamily,
  localApiServesAccountData,
} from "../../coin-modules/registry";
import { getCurrencyConfiguration } from "../../config";

/** The page size the generic bridge sends the currency's coin module, `undefined` when the module takes no `limit`. */
export function pageSizeOf({ id, family }: CryptoCurrency): number | undefined {
  const familyPageSize = DEFAULT_PAGE_SIZE_BY_FAMILY[family];
  if (familyPageSize === undefined) return undefined;
  return resolveOperationHistoryBound(id, family).pageSize ?? familyPageSize;
}

function currencyOrUndefined(currencyId: string): CryptoCurrency | undefined {
  try {
    return getCryptoCurrencyById(currencyId);
  } catch {
    return undefined;
  }
}

function configurationOf(currencyId: string): Promise<CurrencyConfig> {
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

const contextOf = (currencyId: string): Context<CurrencyConfig> => ({
  config: (id?: string) => configurationOf(id ?? currencyId),
  logger: (type, message, data) =>
    log(String(type), message === undefined ? undefined : String(message), data),
});

async function loadBridgeApi(currency: CryptoCurrency): Promise<BridgeApi> {
  const bridgeApi = await loadBridgeApiForFamily(currency.family);
  return typeof bridgeApi === "function" ? bridgeApi(currency) : (bridgeApi ?? {});
}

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
    const { derivationPath } = account.descriptor;
    const { publicKey } = await signer.getAddress(device.compatDeviceId, {
      currency,
      path: derivationPath,
      derivationMode: derivationOfPath(currency, derivationPath, false)?.derivationMode ?? "",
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

export type AccountModuleHostPortsOptions = {
  /** The currencies whose UTXO coin module is loaded from the family registry; by default those `config_generic_account_module` lists. */
  loadsUtxoCoinModule?: (currencyId: string) => boolean;
  createSingleAddressCoinModule?: (currencyId: string) => SingleAddressCoinModule;
  getContext?: (currencyId: string) => Context<CurrencyConfig>;
};

/** What only Ledger Live holds for the account module host: its currency registry, coin modules, configuration and address rules. */
export function accountModuleHostPorts(
  options: AccountModuleHostPortsOptions = {},
): AccountModuleHostPorts {
  const loadSingleAddressFamily = async (
    currencyId: string,
    needs: { familySigner: boolean },
  ): Promise<SingleAddressFamily | undefined> => {
    const currency = getCryptoCurrencyById(currencyId);
    const bridgeApi = await loadBridgeApi(currency);
    let coinModule: SingleAddressCoinModule;
    let rawCoinModule: object;
    if (options.createSingleAddressCoinModule) {
      coinModule = options.createSingleAddressCoinModule(currencyId);
      rawCoinModule = coinModule;
    } else {
      const createLocalApi = await loadLocalApiForFamily(currency.family);
      const localApi = createLocalApi?.(currency.id);
      if (!localApi) return undefined;
      rawCoinModule = localApi;
      coinModule = withLogging(withDefaults(localApi)) as unknown as SingleAddressCoinModule;
    }
    const signTransaction = needs.familySigner
      ? await familySignerOf(currency, bridgeApi)
      : undefined;
    const pageSize = pageSizeOf(currency);
    const { getTokenFromAsset } = bridgeApi;
    return {
      coinModule,
      rawCoinModule,
      ...(pageSize === undefined ? {} : { pageSize }),
      ...(bridgeApi.balanceOptions
        ? { balanceOptions: bridgeApi.balanceOptions as Record<string, unknown> }
        : {}),
      partitionsNativeBalance: bridgeApi.partitionsNativeBalance === true,
      usesStakingPositions: bridgeApi.usesStakingPositions === true,
      enrichesStaking: Boolean(bridgeApi.enrichStakingResources || bridgeApi.getKnownValidatorIds),
      ...(getTokenFromAsset
        ? { resolveTokenId: async asset => (await getTokenFromAsset(asset))?.id }
        : {}),
      ...(signTransaction ? { signTransaction } : {}),
    };
  };

  return {
    servesSingleAddress: currencyId => {
      try {
        return localApiServesAccountData(getCryptoCurrencyById(currencyId));
      } catch {
        return false;
      }
    },
    loadSingleAddressFamily,
    loadsUtxoCoinModule:
      options.loadsUtxoCoinModule ??
      (currencyId => {
        const currency = currencyOrUndefined(currencyId);
        return currency !== undefined && isAccountModuleCurrency(currency);
      }),
    loadUtxoCoinModule: async currencyId => {
      const createUtxoCoinModule = await loadUtxoCoinModuleForFamily(
        getCryptoCurrencyById(currencyId).family,
      );
      if (!createUtxoCoinModule) return undefined;
      return withDefaults(createUtxoCoinModule() as never) as unknown as UtxoCoinModuleApi;
    },
    a4Of: a4OptionsOf,
    contextOf: options.getContext ?? contextOf,
    derivationOf: descriptor => {
      const { derivationMode, index } = toLegacyAccount(descriptor);
      return { derivationMode, index };
    },
    addressOf: addressFromKey,
    keyIsReceiveAddress,
    withReceiveMemo: (currencyId, receive) => withMemo(getCryptoCurrencyById(currencyId), receive),
    receiveFromDescriptor,
    operationsPageSizeOf: currencyId => {
      const currency = currencyOrUndefined(currencyId);
      return currency && pageSizeOf(currency);
    },
    usesMockData: usesMockBridges,
  };
}
