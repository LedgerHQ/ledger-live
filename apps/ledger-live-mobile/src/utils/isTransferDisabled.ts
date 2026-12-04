import type { Account, AccountLike } from "@ledgerhq/types-live";
import perFamilyIsTransferDisabled from "~/generated/isTransferDisabled";
import { getAccountFamily } from "./getAccountFamily";

/** An account the family blocks from sending, such as a frozen XRPL token */
export type IsTransferDisabled = (
  account: AccountLike,
  parentAccount: Account | null | undefined,
) => boolean;

function hasIsTransferDisabled(family: string): family is keyof typeof perFamilyIsTransferDisabled {
  return Object.hasOwn(perFamilyIsTransferDisabled, family);
}

export const isTransferDisabled: IsTransferDisabled = (account, parentAccount) => {
  const family = getAccountFamily(account, parentAccount);
  if (!family || !hasIsTransferDisabled(family)) return false;
  return perFamilyIsTransferDisabled[family](account, parentAccount);
};
