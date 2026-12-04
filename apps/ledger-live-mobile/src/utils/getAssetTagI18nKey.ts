import type { Account, AccountLike } from "@ledgerhq/types-live";
import perFamilyGetAssetTagI18nKey from "~/generated/getAssetTagI18nKey";
import { getAccountFamily } from "./getAccountFamily";

/** i18n key of a tag shown next to the asset name in asset lists, such as "Frozen" */
export type GetAssetTagI18nKey = (
  account: AccountLike,
  parentAccount: Account | null | undefined,
) => string | undefined;

function hasGetAssetTagI18nKey(family: string): family is keyof typeof perFamilyGetAssetTagI18nKey {
  return Object.hasOwn(perFamilyGetAssetTagI18nKey, family);
}

export const getAssetTagI18nKey: GetAssetTagI18nKey = (account, parentAccount) => {
  const family = getAccountFamily(account, parentAccount);
  if (!family || !hasGetAssetTagI18nKey(family)) return undefined;
  return perFamilyGetAssetTagI18nKey[family](account, parentAccount);
};
