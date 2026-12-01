import BigNumber from "bignumber.js";
import { boundByTransaction } from "./boundByTransaction";
import {
  emptyHistoryCache,
  encodeTokenAccountId,
} from "@ledgerhq/ledger-wallet-framework/account/index";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { SyncConfig, TokenAccount } from "@ledgerhq/types-live";
import {
  encodeOperationId,
  encodeSubOperationId,
} from "@ledgerhq/ledger-wallet-framework/operation";
import { AssetInfo, Balance } from "@ledgerhq/coin-module-framework/api/types";
import type { FamilyAccountShape } from "@ledgerhq/ledger-wallet-framework/api/types";
import { mergeOps } from "../jsHelpers";
import { cleanedOperation } from "./utils";
import { OperationCommon } from "./types";

const SUB_OPERATION_INDEX = /-i(\d+)$/;

function tokenOperationId(accountId: string, op: OperationCommon): string {
  const index = SUB_OPERATION_INDEX.exec(op.id ?? "")?.[1];
  return index === undefined
    ? encodeOperationId(accountId, op.hash, op.extra?.ledgerOpType)
    : encodeSubOperationId(accountId, op.hash, op.extra?.ledgerOpType, index);
}

function buildTokenAccount({
  id,
  parentAccountId,
  assetBalance,
  token,
  operations,
}: {
  id: string;
  parentAccountId: string;
  assetBalance: Balance;
  token: TokenCurrency;
  operations: OperationCommon[];
}): TokenAccount {
  const balance = new BigNumber(assetBalance.value.toString() || "0");

  // TODO: recheck this logic
  const spendableBalance = new BigNumber(assetBalance.value.toString()).minus(
    new BigNumber(assetBalance.locked?.toString() || "0"),
  );

  const tokenOperations = operations.map(op =>
    cleanedOperation({
      ...op,
      id: tokenOperationId(id, op),
      accountId: id,
      type: op.extra?.ledgerOpType,
      contract: token.contractAddress,
      value: op.extra?.assetAmount ? new BigNumber(op.extra?.assetAmount) : op.value,
      senders: op.extra?.assetSenders ?? op.senders,
      recipients: op.extra?.assetRecipients ?? op.recipients,
    }),
  );

  return {
    type: "TokenAccount",
    id,
    parentId: parentAccountId,
    token,
    operationsCount: operations.length,
    operations: tokenOperations,
    pendingOperations: [],
    balance,
    spendableBalance: spendableBalance,
    swapHistory: [],
    // Oldest of the operations passed in -- under an operation-history bound this can be more
    // recent than the token's real first activity, since older operations were never fetched.
    // Accepted as cosmetic: nothing downstream treats creationDate as a completeness guarantee.
    creationDate: operations.length > 0 ? operations[operations.length - 1].date : new Date(),
    balanceHistoryCache: emptyHistoryCache, // calculated in the jsHelpers
  };
}

function assetReferenceKey(reference: string, exactAssetMatch?: boolean): string {
  return exactAssetMatch ? reference : reference.toLowerCase();
}

/**
 * Groups `operations` once by (`assetReferenceKey`, `assetOwner`) so that each token's
 * matching operations can be looked up instead of refiltering the whole list. Only string
 * references are indexed: a non-string one can never match a string balance reference (see
 * `nonStringReferenceOperations`).
 */
function indexOperationsByAssetReference(
  operations: OperationCommon[],
  exactAssetMatch?: boolean,
): {
  byReferenceKey: Map<string, Map<unknown, OperationCommon[]>>;
  nonStringReferenceOperations: OperationCommon[];
} {
  const byReferenceKey = new Map<string, Map<unknown, OperationCommon[]>>();
  const nonStringReferenceOperations: OperationCommon[] = [];

  for (const op of operations) {
    const assetReference = op.extra.assetReference;
    if (typeof assetReference !== "string") {
      nonStringReferenceOperations.push(op);
      continue;
    }

    const key = assetReferenceKey(assetReference, exactAssetMatch);
    let byOwner = byReferenceKey.get(key);
    if (!byOwner) {
      byOwner = new Map();
      byReferenceKey.set(key, byOwner);
    }

    const owner = op.extra.assetOwner;
    const bucket = byOwner.get(owner);
    if (bucket) {
      bucket.push(op);
    } else {
      byOwner.set(owner, [op]);
    }
  }

  return { byReferenceKey, nonStringReferenceOperations };
}

export async function buildSubAccounts({
  accountId,
  allTokenAssetsBalances,
  syncConfig,
  operations,
  getTokenFromAsset,
  familyShapes,
  exactAssetMatch,
}: {
  accountId: string;
  allTokenAssetsBalances: Balance[];
  syncConfig: SyncConfig;
  operations: OperationCommon[];
  getTokenFromAsset?: (asset: AssetInfo) => Promise<TokenCurrency | undefined>;
  familyShapes?: Record<string, FamilyAccountShape>;
  exactAssetMatch?: boolean;
}): Promise<TokenAccount[]> {
  const { blacklistedTokenIds = [] } = syncConfig;
  const tokenAccounts: TokenAccount[] = [];

  if (allTokenAssetsBalances.length === 0 || !getTokenFromAsset) {
    return tokenAccounts;
  }

  const tokenBalances = await Promise.all(
    allTokenAssetsBalances.map(async balance => ({
      balance,
      token: await getTokenFromAsset(balance.asset),
    })),
  );

  const { byReferenceKey, nonStringReferenceOperations } = indexOperationsByAssetReference(
    operations,
    exactAssetMatch,
  );

  for (const { balance, token } of tokenBalances) {
    // NOTE: for future tokens, will need to check over currencyName/standard(erc20,trc10,trc20, etc)/id
    if (token && !blacklistedTokenIds.includes(token.id)) {
      const asset = balance.asset;
      const assetReference = "assetReference" in asset ? asset.assetReference : undefined;
      const assetOwner = "assetOwner" in asset ? asset.assetOwner : undefined;
      // assetReference compared case-insensitively unless `exactAssetMatch`: a chain's own
      // listOperations output and its balance/getAssetFromToken derivation aren't guaranteed to
      // agree on reference casing (observed on Stacks -- one path lowercases a composite
      // contract-address string, the other returns it verbatim), so an exact-string match here
      // would silently drop an operation from its subAccount.
      const matchingOperations =
        typeof assetReference === "string"
          ? (byReferenceKey
              .get(assetReferenceKey(assetReference, exactAssetMatch))
              ?.get(assetOwner) ?? [])
          : nonStringReferenceOperations.filter(
              op =>
                op.extra.assetReference === assetReference && op.extra.assetOwner === assetOwner,
            );

      tokenAccounts.push({
        // By `id` first: one contract address can have several tokens (an XRPL issuer)
        ...(familyShapes?.[token.id] ?? familyShapes?.[token.contractAddress]),
        ...buildTokenAccount({
          id: encodeTokenAccountId(accountId, token),
          parentAccountId: accountId,
          assetBalance: balance,
          token,
          operations: matchingOperations,
        }),
      });
    }
  }

  return tokenAccounts;
}

/**
 * Keeps only what the chain still reports, carrying the stored operations of a token that stays.
 *
 * `maxOperations`, when set, bounds a sub-account's stored operations the same way the parent
 * account's history is bounded: `mergeOps` below only ever grows the merged list, so a token
 * still receiving transfers would otherwise accumulate operations forever across syncs -- on the
 * reference account the token operations are the bulk of the volume, dwarfing the parent's own.
 * Operations are newest-first, so keeping the head keeps the newest. `undefined` is unbounded,
 * identical to today's behaviour.
 *
 * The bound applies to sub-accounts this sync *creates* as well as to the ones it merges. A newly
 * discovered token is not exempt: `paginateOperations` returns the whole page that reached the
 * bound rather than cutting a transaction in half, so a walk bounded at N can hand back up to N
 * plus one page, and all of that overshoot can belong to a single token.
 */
/**
 * Applies the shared transaction-boundary cut to one sub-account, keeping `operationsCount` in
 * step with what was retained. The rule itself, and why a whole hash group survives the cut, is
 * documented on {@link boundByTransaction}.
 */
function boundOperations(subAccount: TokenAccount, maxOperations?: number): TokenAccount {
  const operations = boundByTransaction(subAccount.operations, maxOperations);
  if (operations === subAccount.operations) return subAccount;

  return { ...subAccount, operations, operationsCount: operations.length };
}

export function mergeSubAccounts(
  oldSubAccounts: Array<TokenAccount>,
  newSubAccounts: Array<TokenAccount>,
  maxOperations?: number,
): Array<TokenAccount> {
  if (!oldSubAccounts.length) {
    return newSubAccounts.map(subAccount => boundOperations(subAccount, maxOperations));
  }

  const oldSubAccountsByTokenId = Object.fromEntries(
    oldSubAccounts.map((account): [string, TokenAccount] => [String(account.token.id), account]),
  );

  return newSubAccounts.map(newSubAccount => {
    const existingSubAccount = oldSubAccountsByTokenId[String(newSubAccount.token.id)];
    if (!existingSubAccount) return boundOperations(newSubAccount, maxOperations);

    const mergedOperations = mergeOps(existingSubAccount.operations, newSubAccount.operations);
    const { operations } = boundOperations(
      { ...newSubAccount, operations: mergedOperations },
      maxOperations,
    );
    return {
      ...newSubAccount,
      operations,
      operationsCount: operations.length,
      pendingOperations: existingSubAccount.pendingOperations,
      swapHistory: existingSubAccount.swapHistory,
      balanceHistoryCache: existingSubAccount.balanceHistoryCache,
      creationDate: existingSubAccount.creationDate,
    };
  });
}
