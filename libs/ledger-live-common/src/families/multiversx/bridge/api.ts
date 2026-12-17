import type { AssetInfo } from "@ledgerhq/coin-module-framework/api/types";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { Account } from "@ledgerhq/types-live";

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
  const mode = transaction.mode;

  switch (mode) {
    case "send":
    case undefined:
      return "send";
    case "delegate":
    case "unDelegate":
    case "claimRewards":
    case "withdraw":
    case "reDelegateRewards":
      return mode;
    default:
      throw new Error(`Unsupported MultiversX transaction mode: ${mode}`);
  }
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

export default function multiversxBridge(currency: CryptoCurrency): BridgeApi {
  return {
    getTokenFromAsset: (asset: AssetInfo) => getTokenFromAsset(currency, asset),
    getAssetFromToken,
    computeIntentType: (transaction: Record<string, unknown>) => computeIntentType(transaction),
    validatesRefusedEstimation: true,
    getDeviceSignOptions,
  };
}
