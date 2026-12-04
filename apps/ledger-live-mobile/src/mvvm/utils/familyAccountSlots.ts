import type { Account, AccountLike } from "@ledgerhq/types-live";
import perFamilyGetAssetTagI18nKey from "~/generated/getAssetTagI18nKey";
import perFamilyIsTransferDisabled from "~/generated/isTransferDisabled";

/** An account the family blocks from sending, such as a frozen XRPL token */
export type IsTransferDisabled = (
  account: AccountLike,
  parentAccount: Account | null | undefined,
) => boolean;

/** i18n key of a tag shown next to the asset name in asset lists, such as "Frozen" */
export type GetAssetTagI18nKey = (
  account: AccountLike,
  parentAccount: Account | null | undefined,
) => string | undefined;

function getAccountFamily(
  account: AccountLike,
  parentAccount: Account | null | undefined,
): string | undefined {
  return account.type === "Account" ? account.currency.family : parentAccount?.currency.family;
}

function hasIsTransferDisabled(family: string): family is keyof typeof perFamilyIsTransferDisabled {
  return Object.hasOwn(perFamilyIsTransferDisabled, family);
}

function hasGetAssetTagI18nKey(family: string): family is keyof typeof perFamilyGetAssetTagI18nKey {
  return Object.hasOwn(perFamilyGetAssetTagI18nKey, family);
}

export const isTransferDisabled: IsTransferDisabled = (account, parentAccount) => {
  const family = getAccountFamily(account, parentAccount);
  if (!family || !hasIsTransferDisabled(family)) return false;
  return perFamilyIsTransferDisabled[family](account, parentAccount);
};

export const getAssetTagI18nKey: GetAssetTagI18nKey = (account, parentAccount) => {
  const family = getAccountFamily(account, parentAccount);
  if (!family || !hasGetAssetTagI18nKey(family)) return undefined;
  return perFamilyGetAssetTagI18nKey[family](account, parentAccount);
};
