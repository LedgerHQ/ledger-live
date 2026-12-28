import type { AccountUUID } from "@domain/entity-account";
import { CryptoOrTokenCurrencyIdSchema, type CryptoOrTokenCurrency } from "@domain/entity-currency";
import type { Feature, Features, PartialFeatures } from "@shared/feature-flags";
import type { GetReceiveFamilyConfig, ReceiveTarget } from "../types";
import { resolveReceiveFamilyConfig } from "./resolveReceiveFamilyConfig";

type NewReceiveFlowFlag = Feature<NonNullable<Features["newReceiveFlow"]["params"]>>;

export type ResolveReceiveRouteInput = Readonly<{
  flag: NewReceiveFlowFlag | null | undefined;
  accountUUID: AccountUUID | undefined;
  asset: Pick<CryptoOrTokenCurrency, "id" | "type">;
  /** The id of the main account's currency. */
  currencyId: string;
  familyConfig: GetReceiveFamilyConfig | undefined;
  featureFlags: PartialFeatures;
}>;

/**
 * Where the new receive flow opens, or `undefined` for the legacy flow: the flag is off, the
 * account model does not hold the account yet, or the family keeps the legacy flow.
 */
export function resolveReceiveRoute({
  flag,
  accountUUID,
  asset,
  currencyId,
  familyConfig,
  featureFlags,
}: ResolveReceiveRouteInput): ReceiveTarget | undefined {
  if (!flag?.enabled || !accountUUID) return undefined;
  const assetId = CryptoOrTokenCurrencyIdSchema.safeParse(asset.id);
  if (!assetId.success) return undefined;

  const { isSupported } = resolveReceiveFamilyConfig({
    currencyId,
    familyConfig: familyConfig?.({ asset, featureFlags }),
    excludedCurrencyIds: flag.params?.excludedCurrencyIds ?? [],
  });
  return isSupported ? { accountUUID, assetId: assetId.data } : undefined;
}
