import {
  fromJsonOperation,
  toJsonOperation,
  type CraftedAccountTransaction,
  type JsonOperation,
} from "@ledgerhq/account-module-framework";

type CraftedRaw = { transaction: string; operation: JsonOperation };

/** What the broadcast needs of a crafted transaction, as `rawData.accountModule` of the signed operation. */
export function toCraftedRaw({ transaction, operation }: CraftedAccountTransaction): CraftedRaw {
  return { transaction, operation: toJsonOperation(operation) };
}

export function fromCraftedRaw(raw: unknown): CraftedAccountTransaction {
  const { transaction, operation } = raw as CraftedRaw;
  return { transaction, operation: fromJsonOperation(operation) };
}
