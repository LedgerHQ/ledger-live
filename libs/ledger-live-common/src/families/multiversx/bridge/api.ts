import BigNumber from "bignumber.js";
import invariant from "invariant";
import type { AssetInfo } from "@ledgerhq/coin-module-framework/api/types";
import type { MultiversXCoinConfig } from "@ledgerhq/coin-multiversx/config";
import { toMultiversXMode } from "@ledgerhq/coin-multiversx/logic";
import { createNetworkApi } from "@ledgerhq/coin-multiversx/network/api";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import type {
  BridgeApi,
  FamilyAccountShape,
  OptimisticOperationDescriptor,
} from "@ledgerhq/ledger-wallet-framework/api/types";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { Account } from "@ledgerhq/types-live";
import { buildContext } from "../../../bridge/generic-coin-framework/api/context";

export async function getTokenFromAsset(
  currency: CryptoCurrency,
  asset: AssetInfo,
): Promise<TokenCurrency | undefined> {
  const result =
    "assetReference" in asset &&
    typeof asset.assetReference === "string" &&
    "assetOwner" in asset &&
    typeof asset.assetOwner === "string"
      ? await getCryptoAssetsStore().findTokenByAddressInCurrency(
          asset.assetOwner,
          currency.id,
          asset.assetReference,
        )
      : undefined;
  return result;
}

export function getAssetFromToken(token: TokenCurrency): AssetInfo | undefined {
  if (!token.tokenIdentifier) return undefined;
  return {
    type: token.tokenType,
    assetReference: token.tokenIdentifier,
    assetOwner: token.contractAddress,
  };
}

export function computeIntentType(transaction: Record<string, unknown>): string {
  const mode = toMultiversXMode(transaction.mode);
  invariant(mode, `Unsupported MultiversX transaction mode: ${transaction.mode}`);

  return mode;
}

export function buildAccountShape(
  currency: CryptoCurrency,
): (address: string) => Promise<FamilyAccountShape> {
  return async (address: string): Promise<FamilyAccountShape> => {
    const config = await buildContext<MultiversXCoinConfig>(currency.id).config();
    const api = createNetworkApi(config.apiEndpoint, config.delegationApiEndpoint);

    const [details, delegations] = await Promise.all([
      api.getAccountDetails(address),
      api.getAccountDelegations(address),
    ]);

    return {
      multiversxResources: {
        delegations,
        nonce: details.nonce,
        // The legacy sync maps a missing value to false too.
        isGuarded: Boolean(details.isGuarded),
      },
    };
  };
}

/** app-multiversx needs the token's CAL descriptor to clear-sign an ESDT transfer: `../signer.ts` sends it. */
export function getDeviceSignOptions(
  transaction: Record<string, unknown>,
  account: Account,
): Record<string, unknown> | undefined {
  const { subAccountId } = transaction;
  const subAccount = account.subAccounts?.find(sub => sub.id === subAccountId);
  if (!subAccount) return undefined;

  return { token: subAccount.token };
}

/** Staking modes other than `delegate` spend only the fee: their amount must not be locked while pending. */
export function describeOptimisticOperation(
  mode: string,
  _account: Account,
  transaction: Record<string, unknown>,
): OptimisticOperationDescriptor | undefined {
  const extra = { amount: transaction.amount, contract: transaction.recipient };
  const zero = new BigNumber(0);

  switch (toMultiversXMode(mode)) {
    case "delegate":
      return { extra };
    case "unDelegate":
      return { extra, type: "UNDELEGATE", value: zero };
    case "claimRewards":
      return { extra, type: "REWARD", value: zero };
    case "reDelegateRewards":
      return { extra, type: "DELEGATE", value: zero };
    case "withdraw":
      return { extra, value: zero };
    default:
      return undefined;
  }
}

// No balanceOptions: getBalance lists every ESDT and rejects options.
export default function multiversxBridge(currency: CryptoCurrency): BridgeApi {
  return {
    buildAccountShape: buildAccountShape(currency),
    getTokenFromAsset: (asset: AssetInfo) => getTokenFromAsset(currency, asset),
    getAssetFromToken,
    computeIntentType: (transaction: Record<string, unknown>) => computeIntentType(transaction),
    validatesRefusedEstimation: true,
    stakingSupported: true,
    excludesFeesPaidByOthers: true,
    getDeviceSignOptions,
    describeOptimisticOperation,
  };
}
