import type { AccountUUID } from "@domain/entity-account";
import { CryptoOrTokenCurrencyIdSchema, type CryptoOrTokenCurrency } from "@domain/entity-currency";
import type { Feature, Features, PartialFeatures } from "@shared/feature-flags";
import type { GetReceiveFamilyConfig, ReceiveTarget } from "../types";
import { resolveReceiveFamilyConfig } from "./resolveReceiveFamilyConfig";

type NewReceiveFlowFlag = Feature<NonNullable<Features["newReceiveFlow"]["params"]>>;

export type ResolveReceiveRouteInput<A> = Readonly<{
  flag: NewReceiveFlowFlag | null | undefined;
  accountUUID: AccountUUID | undefined;
  asset: Pick<CryptoOrTokenCurrency, "id" | "type">;
  family: string;
  familyConfig: GetReceiveFamilyConfig<A> | undefined;
  featureFlags: PartialFeatures;
  legacyAccount?: A;
}>;

/**
 * Where the new receive flow opens, or `undefined` for the legacy flow: the flag is off, the
 * account model does not hold the account yet, or the family keeps the legacy flow.
 */
export function resolveReceiveRoute<A>({
  flag,
  accountUUID,
  asset,
  family,
  familyConfig,
  featureFlags,
  legacyAccount,
}: ResolveReceiveRouteInput<A>): ReceiveTarget | undefined {
  if (!flag?.enabled || !accountUUID) return undefined;
  const assetId = CryptoOrTokenCurrencyIdSchema.safeParse(asset.id);
  if (!assetId.success) return undefined;

  const { isSupported } = resolveReceiveFamilyConfig({
    family,
    familyConfig: familyConfig?.({ asset, featureFlags, legacyAccount }),
    excludedFamilies: flag.params?.excludedFamilies ?? [],
  });
  return isSupported ? { accountUUID, assetId: assetId.data } : undefined;
}
