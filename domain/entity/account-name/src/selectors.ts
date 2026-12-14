import { accountsSlice, type AccountEntry, type AccountsState } from "@domain/entity-account";
import { findCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { derivationFromPath } from "@domain/entity-derivation-mode";
import { getDefaultAccountNameForCurrencyIndex } from "./accountName";
import { type AccountNamesState } from "./schema";

const { selectAccountEntry } = accountsSlice.getSelectors();

/** Through the account's legacy id: a remote-only account has no name yet. */
export const selectAccountNameByUUID = (
  names: AccountNamesState,
  accounts: AccountsState,
  accountUUID: AccountEntry["accountUUID"],
): string | undefined => {
  const legacyId = selectAccountEntry(accounts, accountUUID)?.legacyId;
  return legacyId && names.get(legacyId);
};

const fallbackIndexForSharedPath = (
  accounts: AccountsState,
  accountUUID: AccountEntry["accountUUID"],
  network: AccountEntry["descriptor"]["network"],
  path: AccountEntry["descriptor"]["path"],
): number => {
  let position = 0;
  for (const uuid of accounts.ids) {
    if (uuid === accountUUID) return position;
    const other = accounts.entities[uuid]?.descriptor;
    if (other?.network === network && other.path === path) position++;
  }
  return position;
};

export const selectAccountDisplayNameByUUID = (
  names: AccountNamesState,
  accounts: AccountsState,
  accountUUID: AccountEntry["accountUUID"],
): string | undefined => {
  const name = selectAccountNameByUUID(names, accounts, accountUUID);
  if (name) return name;
  const descriptor = selectAccountEntry(accounts, accountUUID)?.descriptor;
  if (!descriptor) return undefined;
  const currency = findCryptoCurrencyById(descriptor.network);
  if (!currency) return undefined;
  const derivation = derivationFromPath(currency, descriptor.path);
  if (!derivation) return undefined;
  const index =
    derivation.index ??
    fallbackIndexForSharedPath(accounts, accountUUID, descriptor.network, descriptor.path);
  return getDefaultAccountNameForCurrencyIndex({ currency, index });
};
