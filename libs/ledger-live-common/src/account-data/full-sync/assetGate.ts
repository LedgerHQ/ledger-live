import type { Account } from "@ledgerhq/types-live";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import type { AccountTarget } from "@domain/api-account-data";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import {
  AccountAssetGateSchema,
  type AccountAssetGate,
  type AssetGate,
  type AssetGateQuery,
} from "@domain/entity-account-gate";
import { currencyIdFromNetwork } from "@domain/entity-network";
import { loadAssetGateForFamily } from "../../coin-modules/registry";
import { FullSyncAssetNotOnAccountError, FullSyncQueryRequiredError } from "./errors";

/** The `assetGate` kind: the asset is checked against the account's network first, and only a family with activation syncs. `assetId` is opaque: the token store tells its network. */
export async function toAssetGate(
  target: AccountTarget,
  query: AssetGateQuery | undefined,
  sync: (target: AccountTarget) => Promise<Account>,
): Promise<AccountAssetGate> {
  if (!query) throw new FullSyncQueryRequiredError("assetGate reads one asset: pass its assetId");
  const { assetId } = query;
  const currency = getCryptoCurrencyById(currencyIdFromNetwork(target.descriptor.network));
  const answer = (gate: AssetGate | null) => AccountAssetGateSchema.parse({ assetId, gate });
  if (assetId === currency.id) return answer(null);
  const [familyAssetGate, token] = await Promise.all([
    loadAssetGateForFamily(currency.family),
    getCryptoAssetsStore().findTokenById(assetId),
  ]);
  if (!token || token.parentCurrencyId !== currency.id) {
    throw new FullSyncAssetNotOnAccountError(`${assetId} is not on ${currency.id}`);
  }
  if (!familyAssetGate) return answer(null);
  return answer(familyAssetGate(await sync(target), token));
}
