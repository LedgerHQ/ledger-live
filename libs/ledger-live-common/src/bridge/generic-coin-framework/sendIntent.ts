import type {
  FeeEstimation,
  TransactionValidation,
} from "@ledgerhq/coin-module-framework/api/types";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";
import type { Account } from "@ledgerhq/types-live";
import { toAccountIntent } from "./account-module/intent";
import { accountModuleOf } from "./account-module/send";
import { getCoinModuleApi } from "./api";
import { buildContext } from "./api/context";
import type { GenericTransaction } from "./types";
import { extractBalances, transactionToIntent } from "./utils";

type EstimateFeesOptions = { customFeesParameters?: FeeEstimation["parameters"] };

export type SendIntent = {
  estimateFees: (...options: [EstimateFeesOptions?]) => Promise<FeeEstimation>;
  validate: (customFees: FeeEstimation) => Promise<TransactionValidation>;
};

export type ToSendIntent = (
  transaction: GenericTransaction,
  buildIntentData?: BridgeApi["buildIntentData"],
) => SendIntent;

/** Turns transactions into intents of the account module for a listed currency, else of the coin module. */
export async function sendIntentsOf(
  account: Account,
  kind: string,
  bridgeApi: BridgeApi,
): Promise<ToSendIntent> {
  const accountModule = await accountModuleOf(account, kind, bridgeApi);
  if (accountModule) {
    const { module, context, data } = accountModule;
    return (transaction, buildIntentData = bridgeApi.buildIntentData) => {
      const intent = toAccountIntent(
        account,
        transaction,
        bridgeApi.computeIntentType,
        buildIntentData,
      );
      return {
        estimateFees: (...options) => module.estimateFees(context, data, intent, ...options),
        validate: customFees => module.validateIntent(context, data, intent, { customFees }),
      };
    };
  }

  const coinModuleApi = await getCoinModuleApi(account.currency.id, kind);
  const context = buildContext(account.currency.id);
  return (transaction, buildIntentData = bridgeApi.buildIntentData) => {
    const intent = transactionToIntent(
      account,
      transaction,
      bridgeApi.computeIntentType,
      intent => coinModuleApi.craftTransactionData(context, intent),
      buildIntentData,
    );
    return {
      estimateFees: (...options) => coinModuleApi.estimateFees(context, intent, ...options),
      validate: customFees =>
        coinModuleApi.validateIntent(
          context,
          intent,
          extractBalances(
            account,
            bridgeApi.getAssetFromToken,
            bridgeApi.partitionsNativeBalance,
            bridgeApi.getHeldNativeAmount,
          ),
          { customFees },
        ),
    };
  };
}
