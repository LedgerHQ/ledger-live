import BigNumber from "bignumber.js";
import type { CryptoCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import type { GetAddressFn } from "@ledgerhq/ledger-wallet-framework/bridge/getAddressWrapper";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import type { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import type { AccountBridge, CurrencyBridge } from "@ledgerhq/types-live";
import type { BridgeStrategy } from "@ledgerhq/coin-tester/types";
import type { PolkadotCoinConfig, PolkadotContext } from "@ledgerhq/coin-polkadot/config";
import { createBridges } from "@ledgerhq/coin-polkadot/bridge/index";
import resolver from "@ledgerhq/coin-polkadot/signer/index";
import type {
  PolkadotAccount,
  Transaction as PolkadotTransaction,
} from "@ledgerhq/coin-polkadot/types";
import { getCoinFrameworkAccountBridge } from "@ledgerhq/live-common/bridge/generic-coin-framework/accountBridge";
import { getCoinFrameworkCurrencyBridge } from "@ledgerhq/live-common/bridge/generic-coin-framework/currencyBridge";
import type { GenericTransaction } from "@ledgerhq/live-common/bridge/generic-coin-framework/types";
import { coinModuleLoaders } from "@ledgerhq/live-common/coin-modules/loaders";
import { registerCoinModules } from "@ledgerhq/live-common/coin-modules/registry";
import { computeIntentType } from "@ledgerhq/live-common/families/polkadot/bridge/api";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { buildGenericSigner, buildSigner, type PolkadotGenericSigner } from "./signer";

registerCoinModules(coinModuleLoaders);

const DERIVATION_PATH = "44'/354'/0'/0'/0'";

type PolkadotBridges = {
  currencyBridge: CurrencyBridge;
  accountBridge: AccountBridge<GenericTransaction, PolkadotAccount>;
  address: string;
};

type PolkadotFamilySpecificData = {
  validators?: string[];
  era?: string | null;
  rewardDestination?: string | null;
  numSlashingSpans?: number | null;
};

function toLegacyTransaction(transaction: GenericTransaction): PolkadotTransaction {
  const familyData = transaction.familySpecificData as PolkadotFamilySpecificData | undefined;
  return {
    family: "polkadot",
    mode: computeIntentType(transaction),
    amount: transaction.amount,
    recipient: transaction.recipient,
    useAllAmount: transaction.useAllAmount ?? false,
    fees: transaction.fees ?? null,
    validators: familyData?.validators,
    era: familyData?.era ?? null,
    rewardDestination: familyData?.rewardDestination ?? null,
    numSlashingSpans: familyData?.numSlashingSpans ?? null,
  };
}

function adaptLegacyBridge(
  bridge: AccountBridge<PolkadotTransaction, PolkadotAccount>,
): AccountBridge<GenericTransaction, PolkadotAccount> {
  const prepared = new WeakMap<GenericTransaction, PolkadotTransaction>();
  const preparedFor = (transaction: GenericTransaction): PolkadotTransaction => {
    const legacy = prepared.get(transaction);
    if (!legacy) {
      throw new Error("The transaction did not go through prepareTransaction");
    }
    return legacy;
  };

  return {
    sync: bridge.sync,
    receive: bridge.receive,
    broadcast: bridge.broadcast,
    validateAddress: bridge.validateAddress,
    signRawOperation: bridge.signRawOperation,
    getSerializedAddressParameters: bridge.getSerializedAddressParameters,
    assignFromAccountRaw: bridge.assignFromAccountRaw,
    assignToAccountRaw: bridge.assignToAccountRaw,
    fromOperationExtraRaw: bridge.fromOperationExtraRaw,
    toOperationExtraRaw: bridge.toOperationExtraRaw,
    formatAccountSpecifics: bridge.formatAccountSpecifics,
    formatOperationSpecifics: bridge.formatOperationSpecifics,
    getEstimationRecipient: bridge.getEstimationRecipient,
    createTransaction: (): GenericTransaction => ({
      family: "polkadot",
      mode: "send",
      amount: new BigNumber(0),
      recipient: "",
      useAllAmount: false,
      fees: null,
    }),
    updateTransaction: (transaction, patch) => ({
      ...transaction,
      ...patch,
    }),
    prepareTransaction: async (account, transaction) => {
      const legacy = await bridge.prepareTransaction(account, toLegacyTransaction(transaction));
      const result: GenericTransaction = {
        ...transaction,
        amount: legacy.amount,
        fees: legacy.fees ?? null,
      };
      prepared.set(result, legacy);
      return result;
    },
    getTransactionStatus: (account, transaction) =>
      bridge.getTransactionStatus(account, preparedFor(transaction)),
    signOperation: ({ account, transaction, deviceId }) =>
      bridge.signOperation({
        account,
        transaction: preparedFor(transaction),
        deviceId,
      }),
    estimateMaxSpendable: ({ account, parentAccount, transaction }) =>
      bridge.estimateMaxSpendable({
        account,
        parentAccount,
        transaction: transaction ? toLegacyTransaction(transaction) : undefined,
      }),
  } as AccountBridge<GenericTransaction, PolkadotAccount>;
}

export async function getPolkadotBridges(
  strategy: BridgeStrategy,
  currency: CryptoCurrency,
  coinConfig: PolkadotCoinConfig,
): Promise<PolkadotBridges> {
  LiveConfig.setConfig({
    [`config_currency_${currency.id}`]: { type: "object", default: coinConfig },
  } as never);
  setCryptoAssetsStore({
    findTokenById: async () => undefined,
    findTokenByAddressInCurrency: async () => undefined,
    getTokensSyncHash: async () => "",
  });

  if (strategy === "legacy") {
    const context: PolkadotContext = {
      config: async () => coinConfig,
      logger: () => {},
    };
    const signer = await buildSigner();
    const signerContext: Parameters<typeof resolver>[0] = (_, fn) => fn(signer);
    const { accountBridge, currencyBridge } = createBridges(signerContext, context);
    const getAddress = resolver(signerContext);
    const { address } = await getAddress("", {
      path: DERIVATION_PATH,
      currency,
    });

    return {
      currencyBridge,
      accountBridge: adaptLegacyBridge(accountBridge),
      address,
    };
  }

  const signer = await buildGenericSigner();
  const signerContext: SignerContext<PolkadotGenericSigner> = (_deviceId, fn) => fn(signer);
  const getAddress: GetAddressFn = async (deviceId, { path }) =>
    signerContext(deviceId, s => s.getAddress(path));
  const options = { context: signerContext, getAddress };

  const [currencyBridge, accountBridge, { address }] = await Promise.all([
    getCoinFrameworkCurrencyBridge("polkadot", "local", options),
    getCoinFrameworkAccountBridge("polkadot", "local", options),
    signer.getAddress(DERIVATION_PATH),
  ]);

  return {
    currencyBridge,
    accountBridge: accountBridge as unknown as AccountBridge<GenericTransaction, PolkadotAccount>,
    address,
  };
}
