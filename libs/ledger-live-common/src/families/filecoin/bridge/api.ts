import type { AssetInfo } from "@ledgerhq/coin-module-framework/api/types";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";

// The reference is the lowercase contract address, the same value the coin module puts on
// token balances and operations. An unknown contract resolves to undefined, never throws.
export async function getTokenFromAsset(
  currency: CryptoCurrency,
  asset: AssetInfo,
): Promise<TokenCurrency | undefined> {
  if (asset.type !== "erc20" || !("assetReference" in asset) || !asset.assetReference) {
    return undefined;
  }
  return await getCryptoAssetsStore().findTokenByAddressInCurrency(
    asset.assetReference,
    currency.id,
  );
}

export function getAssetFromToken(token: TokenCurrency, owner: string): AssetInfo {
  return {
    type: "erc20",
    assetReference: token.contractAddress.toLowerCase(),
    assetOwner: owner,
  };
}

// No balanceOptions: the coin module finds the token contracts from the account's history.
export default function filecoinBridge(currency: CryptoCurrency): BridgeApi {
  return {
    getTokenFromAsset: async (asset: AssetInfo) => getTokenFromAsset(currency, asset),
    getAssetFromToken: (token: TokenCurrency, owner: string) => getAssetFromToken(token, owner),
    forwardsFeeParametersToCraft: true,
  };
}
