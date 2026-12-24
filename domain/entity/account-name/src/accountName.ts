import type { LooseAnyAccountId } from "@domain/entity-account";
export const MAX_ACCOUNT_NAME_LENGTH = 50;

// Tradeoff, see README: keep this map tiny. If more coins need it, find another approach.
const ACCOUNT_NAME_PREFIX_BY_CURRENCY_ID = new Map([
  ["ripple", "XRPL"],
  ["ripple_testnet", "XRPL (Testnet)"],
  ["ripple_devnet", "XRPL (Devnet)"],
]);

export type AccountForName = {
  id: LooseAnyAccountId;
  type: string;
  currency?: { id?: string; name: string };
  index?: number;
  token?: { name: string };
};

export const normalizeName = (name: string): string =>
  name.replace(/\s+/g, " ").trim().slice(0, MAX_ACCOUNT_NAME_LENGTH);

export const getDefaultAccountNameForCurrencyIndex = ({
  currency,
  index,
}: {
  currency: { id?: string; name: string };
  index: number;
}): string => {
  const prefix = currency.id ? ACCOUNT_NAME_PREFIX_BY_CURRENCY_ID.get(currency.id) : undefined;
  return `${prefix ?? currency.name} ${index + 1}`;
};

export const getDefaultAccountName = (account: AccountForName): string => {
  if (account.type === "Account" && account.currency && account.index !== undefined) {
    return getDefaultAccountNameForCurrencyIndex({
      currency: account.currency,
      index: account.index,
    });
  }
  return account.token?.name ?? account.id;
};

export const validateNameEdition = (
  account: AccountForName,
  name?: string | null | undefined,
): string =>
  normalizeName(name || getDefaultAccountName(account) || "").slice(0, MAX_ACCOUNT_NAME_LENGTH);
