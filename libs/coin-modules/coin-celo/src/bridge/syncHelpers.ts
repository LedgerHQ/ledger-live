import { getSyncHash as baseGetSyncHash } from "@ledgerhq/ledger-wallet-framework/account/index";
import { mergeOps } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { isNFTActive } from "@ledgerhq/ledger-wallet-framework/nft/support";
import { CryptoCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import { Account, TokenAccount } from "@ledgerhq/types-live";
import murmurhash from "imurmurhash";
import type { CeloCoinConfig } from "../config";
import { isTokensEnabled } from "../tuning";

/**
 * List of properties of a sub account that can be updated when 2 "identical" accounts are found
 */
const updatableSubAccountProperties: { name: string; isOps: boolean }[] = [
  { name: "balance", isOps: false },
  { name: "spendableBalance", isOps: false },
  { name: "balanceHistoryCache", isOps: false },
  { name: "operations", isOps: true },
  { name: "pendingOperations", isOps: true },
];

/**
 * In charge of smartly merging sub accounts while maintaining references as much as possible
 */
export const mergeSubAccounts = (
  initialAccount: Account | undefined,
  newSubAccounts: Partial<TokenAccount>[],
): Array<Partial<TokenAccount> | TokenAccount> => {
  const oldSubAccounts: Array<Partial<TokenAccount> | TokenAccount> | undefined =
    initialAccount?.subAccounts;
  if (!oldSubAccounts) {
    return newSubAccounts;
  }

  // Creating a map of already existing sub accounts by id
  const oldSubAccountsById: { [key: string]: Partial<TokenAccount> } = {};
  for (const oldSubAccount of oldSubAccounts) {
    oldSubAccountsById[oldSubAccount.id!] = oldSubAccount;
  }

  // Looping on new sub accounts to compare them with already existing ones
  // Already existing will be updated if necessary (see `updatableSubAccountProperties`)
  // Fresh new sub accounts will be added/pushed after already existing
  const newSubAccountsToAdd: Partial<TokenAccount>[] = [];
  for (const newSubAccount of newSubAccounts) {
    const duplicatedAccount: Partial<TokenAccount> | undefined =
      oldSubAccountsById[newSubAccount.id!];

    // If this sub account was not already in the initialAccount
    if (!duplicatedAccount) {
      // We'll add it later
      newSubAccountsToAdd.push(newSubAccount);
      continue;
    }

    const updates: Partial<TokenAccount> = {};
    for (const { name, isOps } of updatableSubAccountProperties) {
      if (!isOps) {
        // @ts-expect-error FIXME: fix typings
        if (newSubAccount[name] !== duplicatedAccount[name]) {
          // @ts-expect-error FIXME: fix typings
          updates[name] = newSubAccount[name];
        }
      } else {
        // @ts-expect-error FIXME: fix typings
        updates[name] = mergeOps(duplicatedAccount[name], newSubAccount[name]);
      }
    }
    // Updating the operationsCount in case the mergeOps changed it
    updates.operationsCount =
      updates.operations?.length || duplicatedAccount?.operations?.length || 0;

    // Modifying the Map with the updated sub account with a new ref
    oldSubAccountsById[newSubAccount.id!] = {
      ...duplicatedAccount,
      ...updates,
    };
  }
  const updatedSubAccounts = Object.values(oldSubAccountsById);
  return [...updatedSubAccounts, ...newSubAccountsToAdd];
};

/**
 * Bumped whenever stored operations go stale, so that every account syncs again from scratch:
 * 1: fees in their own asset (ADR-068) — token units and `extra.feeAsset`, a FEES operation per
 * token-paid fee, no fee-transfer operations.
 */
const SYNC_VERSION = "1";

/**
 * Method creating a hash that will help triggering or not a full synchronization on an account.
 * As of now, it's checking if a token has been added, removed of changed regarding important properties
 * and if the NFTs are activated/supported on this chain
 *
 * The hashing algorithm selected to create this hash is murmurhash.
 * It's a fast non cryptographic algorithm with low collisions.
 * A collision here would only prevent a potential full sync
 * which would mean not seeing some potential new tokens.
 * This can be fixed by simply removing the account
 * and adding it again, now syncing from block 0.
 */
export const getSyncHash = async (
  config: CeloCoinConfig,
  currency: CryptoCurrency,
  blacklistedTokenIds: string[] = [],
): Promise<string> => {
  const syncHash = await baseGetSyncHash(currency.id, blacklistedTokenIds);
  const isNftSupported = isNFTActive(currency.id);

  // The cache lifetimes change no synced data, so they stay out of the hash.
  const {
    node: { registryCacheTtlMs: _registryTtl, voteSignerCacheTtlMs: _voteSignerTtl, ...node },
    explorer,
  } = config;

  // A sync with tokens off drops the token accounts, so turning them back on must sync from
  // scratch to replay their history. Tokens on adds nothing, so existing hashes stay the same.
  const tokensOff = isTokensEnabled(config) ? "" : "tokensOff";

  const stringToHash =
    syncHash +
    isNftSupported +
    JSON.stringify(node) +
    JSON.stringify(explorer) +
    tokensOff +
    SYNC_VERSION;
  return `0x${murmurhash(stringToHash).result().toString(16).padStart(8, "0")}`;
};

/**
 * Similar to mergeAccount but used to keep previous data we can't fetch on chain
 */
export const createSwapHistoryMap = (
  initialAccount: Account | undefined,
): Map<string, TokenAccount["swapHistory"]> => {
  if (!initialAccount?.subAccounts) return new Map();

  const swapHistoryMap = new Map<string, TokenAccount["swapHistory"]>();
  for (const subAccount of initialAccount.subAccounts) {
    swapHistoryMap.set(subAccount.token.id, subAccount.swapHistory);
  }

  return swapHistoryMap;
};
