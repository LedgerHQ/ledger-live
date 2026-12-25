import BigNumber from "bignumber.js";
import { emptyHistoryCache, encodeTokenAccountId } from "@ledgerhq/ledger-wallet-framework/account";
import { mergeOps } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { promiseAllBatched } from "@ledgerhq/coin-module-framework/promises";
import type { Operation, TokenAccount, AccountId, TokenAccountId } from "@ledgerhq/types-live";
import type { TokenCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import { getAccountListVerdict, isDecodedPltState } from "../network/plt";
import { positiveInt } from "../tuning";
import { baseOperation, paidFeeOf, toOperation } from "./operations";
import type {
  ConcordiumAccount,
  ConcordiumContext,
  ConcordiumOperation,
  ConcordiumResources,
  ConcordiumTokenResources,
  PltAccountToken,
  PltTransferStatus,
  RawOperation,
  Transaction,
} from "../types";

/**
 * Result of one sync's token resolution.
 *
 * Discriminated rather than nullable so that a caller cannot conflate "the
 * chain says this account holds nothing" with "we learned nothing this round" —
 * the difference between clearing an account's tokens and preserving them.
 */
export type ResolvedTokens =
  | { kind: "cleared" }
  | { kind: "unchanged"; unattributedOperations?: true }
  | {
      kind: "resolved";
      subAccounts: TokenAccount[];
      tokens: Record<string, ConcordiumTokenResources>;
      unattributedOperations?: true;
    };

/**
 * Removes `subAccounts` entirely once the account shape has been applied.
 *
 * The shape cannot do this itself: `exactOptionalPropertyTypes` forbids an
 * explicit `undefined`, and omitting the key makes the shallow spread in
 * `makeSync` keep the previous array — the opposite of clearing. Running after
 * that spread is what lets the key be dropped rather than emptied.
 *
 * It matters because `[]` is not inert. Desktop `TokensList` bails on a falsy
 * `subAccounts`, but an empty array passes that guard and, once the currency
 * declares `tokenTypes`, renders the token section and its receive affordance —
 * for a feature that is switched off.
 */
export function stripSubAccounts<A extends { subAccounts?: TokenAccount[] }>(account: A): A {
  if (!("subAccounts" in account)) return account;
  const { subAccounts: _dropped, ...rest } = account;
  return rest as A;
}

/**
 * Turns a {@link ResolvedTokens} into the `subAccounts` slice of an account
 * shape.
 *
 * Omitting the key is not the same as emptying it: `makeSync` spreads the shape
 * over the previous account, so only `unchanged` may omit. `cleared` empties,
 * and {@link stripSubAccounts} drops the key afterwards.
 */
export function subAccountsPatch(resolved: ResolvedTokens): { subAccounts?: TokenAccount[] } {
  switch (resolved.kind) {
    case "resolved":
      return { subAccounts: resolved.subAccounts };
    case "cleared":
      return { subAccounts: [] };
    case "unchanged":
      return {};
  }
}

/**
 * The sub-accounts the account ends up holding, which {@link subAccountsPatch}
 * cannot answer: it omits the key on `unchanged` precisely so the stored list
 * survives, and the stored list is what anything reading the result needs.
 */
export function effectiveSubAccounts(
  resolved: ResolvedTokens,
  previous: TokenAccount[] | undefined,
): TokenAccount[] {
  switch (resolved.kind) {
    case "resolved":
      return resolved.subAccounts;
    case "cleared":
      return [];
    case "unchanged":
      return previous ?? [];
  }
}

/**
 * Applies a {@link ResolvedTokens} to the account's resources.
 *
 * Clearing removes the key rather than setting it to `undefined`, matching
 * `copyResources`, which omits an undefined `tokens` on save.
 */
export function applyTokensToResources(
  resources: ConcordiumResources,
  resolved: ResolvedTokens,
): ConcordiumResources {
  switch (resolved.kind) {
    case "resolved":
      return { ...resources, tokens: resolved.tokens };
    case "cleared": {
      const { tokens: _cleared, ...withoutTokens } = resources;
      return withoutTokens;
    }
    case "unchanged":
      return resources;
  }
}

/** Reduced rather than spread into `Math.min`, which overflows the stack on a long history. */
function oldestDate(operations: Operation[]): Date {
  return new Date(
    operations.reduce(
      (earliest, operation) => Math.min(earliest, operation.date.valueOf()),
      Infinity,
    ),
  );
}

function buildTokenAccount(
  id: TokenAccountId,
  parentId: AccountId,
  token: TokenCurrency,
  balance: BigNumber,
  operations: Operation[],
): TokenAccount {
  return {
    type: "TokenAccount",
    id,
    parentId,
    token,
    balance,
    spendableBalance: balance,
    // Only used for a sub-account this sync invented; `mergeSubAccounts` keeps
    // the stored date for an existing one.
    creationDate: operations.length > 0 ? oldestDate(operations) : new Date(),
    operations,
    operationsCount: operations.length,
    pendingOperations: [],
    balanceHistoryCache: emptyHistoryCache,
    swapHistory: [],
  };
}

/**
 * Builds the CCD operation a PLT transfer leaves on the parent account.
 *
 * The type is decided from the transaction alone and never revised: an
 * operation id embeds its type and `mergeOps` dedups on that id, so one retyped
 * between syncs is stored twice, permanently. Promoting a stored `NONE` to
 * `FEES` later is therefore not an option, and is never needed, since whether
 * the account paid is known when the transaction is read.
 *
 * A zero fee stays `NONE`, which also keeps an incoming transfer out of the
 * parent's history: `NONE` operations are dropped from every list.
 *
 * A reject cause rides this operation rather than the token one because this is
 * the operation that always exists. `operationsForToken` builds a sub-account
 * operation only for a token resolved from `accountTokens` and found in the CAL,
 * and a `NonExistentTokenId` rejection names, by definition, a token that is
 * neither — so the cause would never reach a screen. The memo is left off: it
 * belongs to the transfer, which is the sub-account's row.
 */
export function buildParentOperation(op: RawOperation, accountId: AccountId): ConcordiumOperation {
  const fee = new BigNumber(op.fee);
  const paysFee = fee.isGreaterThan(0);

  const parent = baseOperation(
    paysFee && op.type === "IN" ? paidFeeOf(op) : op,
    accountId,
    paysFee ? "FEES" : "NONE",
    // `FEES` is an outgoing type, so this value is what gets debited from CCD.
    paysFee ? fee : new BigNumber(0),
  );

  return op.rejectCode === undefined
    ? parent
    : { ...parent, extra: { pltRejectCode: op.rejectCode } };
}

/**
 * Resolves the verdict the send path reads, with pause folded in.
 *
 * Pause collapses to `"blocked"` because it is not a list cause, and the send
 * path reports it from the separate `paused` flag anyway. Everything else keeps
 * the list cause, which is the whole point of persisting this value.
 *
 * Not interchangeable with `getAccountListVerdict`, which answers only the list
 * half. The two share a shape, so assigning one to the other compiles and would
 * let a paused token through.
 */
function resolveTransferStatus(entry: PltAccountToken): PltTransferStatus {
  const moduleState = entry.token.tokenState.moduleState;
  if (!isDecodedPltState(moduleState)) return "unknown";
  if (moduleState.paused === true) return "blocked";
  return getAccountListVerdict(entry);
}

/**
 * Checks the fields this module dereferences before it reads them.
 *
 * `Array.isArray` establishes the container, not the entries, and the response
 * is not schema-checked. Validating here costs one token; throwing on a nested
 * access costs the whole account sync.
 */
function isUsableEntry(entry: PltAccountToken): boolean {
  return (
    typeof entry?.token?.tokenId === "string" &&
    entry.token.tokenId.length > 0 &&
    typeof entry.token.tokenState?.decimals === "number"
  );
}

function readPaused(entry: PltAccountToken): boolean | undefined {
  const moduleState = entry.token.tokenState.moduleState;
  return isDecodedPltState(moduleState) ? moduleState.paused : undefined;
}

/**
 * Merges freshly built sub-accounts onto the previous ones, keyed by
 * sub-account id.
 *
 * Only the listed properties are taken from the new object, so anything the
 * previous sync established and this one does not know about survives. Notably
 * `balanceHistoryCache` is preserved: `recalculateAccountBalanceHistories`
 * regenerates a sub-account's cache only when it is reference-identical to the
 * previous one, so replacing it every sync would defeat that check.
 *
 * Unlike the coin-hedera helper this is modelled on, a previous sub-account
 * absent from `newSubAccounts` is dropped rather than carried forward. Callers
 * must therefore only reach this with an authoritative token list — see
 * {@link resolveTokenSubAccounts}.
 *
 * `keepIds` is the exception: ids listed there survive even when absent. It
 * carries tokens the chain still reports but this sync could not trust, so that
 * a data fault is never expressed as the account no longer holding the asset.
 */
export function mergeSubAccounts(
  previous: TokenAccount[] | undefined,
  newSubAccounts: TokenAccount[],
  keepIds: ReadonlySet<TokenAccountId> = new Set(),
  refetchAll = false,
): TokenAccount[] {
  if (!previous?.length) return newSubAccounts;

  const previousById = new Map(previous.map(sub => [sub.id, sub]));

  const merged = newSubAccounts.map(newSubAccount => {
    const old = previousById.get(newSubAccount.id);
    if (!old) return newSubAccount;

    // Discarded on a re-read for the same reason the parent's history is: the
    // walk covered every block, so it already holds everything stored here.
    const operations = mergeOps(refetchAll ? [] : old.operations, newSubAccount.operations);

    return {
      ...old,
      // Taken from the new object: CAL is the source of token metadata, and a
      // renamed or re-denominated token must not keep the stored copy.
      token: newSubAccount.token,
      balance: newSubAccount.balance,
      spendableBalance: newSubAccount.spendableBalance,
      operations,
      operationsCount: operations.length,
    };
  });

  const mergedIds = new Set(merged.map(sub => sub.id));
  const kept = previous.filter(sub => keepIds.has(sub.id) && !mergedIds.has(sub.id));

  return [...merged, ...kept];
}

type ResolvedEntry =
  | { entry: PltAccountToken; token: TokenCurrency; tokenId: string; balance: BigNumber }
  | { untrusted: string; tokenId: string }
  | undefined;

/**
 * `resolveEntries` already refuses to publish a balance whose decimals disagree
 * with CAL; the same disagreement per transfer would render the amount at the
 * wrong scale, so it is dropped. A rejected transfer reports no denomination at
 * all, which is an absence rather than a disagreement, and passes.
 */
function operationsForToken(
  context: ConcordiumContext,
  pltOperations: RawOperation[],
  tokenId: string,
  token: TokenCurrency,
  subAccountId: TokenAccountId,
): Operation[] {
  const magnitude = token.units[0]?.magnitude;

  return pltOperations
    .filter(op => {
      if (op.tokenId !== tokenId) return false;

      if (op.decimals !== undefined && op.decimals !== magnitude) {
        context.logger(
          "concordium-sync",
          `PLT ${tokenId} operation ${op.hash} is denominated in ${op.decimals} decimals, not the curated ${magnitude}, skipping it`,
        );
        return false;
      }

      return true;
    })
    .map(op => toOperation(op, subAccountId));
}

/**
 * Resolves to `undefined` when the lookup itself failed, which is distinct from
 * an entry resolving to `undefined` because the token is not curated.
 */
function resolveEntries(
  context: ConcordiumContext,
  {
    accountTokens,
    currencyId,
    accountId,
    blacklistedTokenIds,
    calLookupConcurrency,
  }: {
    accountTokens: PltAccountToken[];
    currencyId: string;
    accountId: AccountId;
    blacklistedTokenIds: string[];
    calLookupConcurrency: number;
  },
): Promise<ResolvedEntry[] | undefined> {
  return promiseAllBatched(
    calLookupConcurrency,
    accountTokens,
    async (entry: PltAccountToken): Promise<ResolvedEntry> => {
      if (!isUsableEntry(entry)) {
        context.logger(
          "concordium-sync",
          "PLT entry is malformed, skipping it and continuing the sync",
        );
        return undefined;
      }

      const tokenId = entry.token.tokenId;
      const token = await getCryptoAssetsStore().findTokenByAddressInCurrency(tokenId, currencyId);

      if (!token) {
        context.logger("concordium-sync", `PLT ${tokenId} is not in the CAL, skipping`);
        return undefined;
      }

      // A user-hidden token is a deliberate absence, so it drops like an
      // uncurated one rather than being preserved.
      if (blacklistedTokenIds.includes(token.id)) {
        return undefined;
      }

      // Balances arrive in the smallest unit, so both cases below leave the
      // amount undenominable. Both preserve the existing sub-account rather
      // than dropping it — a data fault must not read as a vanished asset — and
      // are logged separately because the remedies differ.
      const chainDecimals = entry.token.tokenState.decimals;
      const calMagnitude = token.units[0]?.magnitude;

      if (calMagnitude === undefined) {
        context.logger(
          "concordium-sync",
          `PLT ${tokenId} has no CAL unit to denominate it, keeping the previous sub-account`,
        );
        return { untrusted: encodeTokenAccountId(accountId, token), tokenId };
      }

      if (calMagnitude !== chainDecimals) {
        context.logger(
          "concordium-sync",
          `PLT ${tokenId} decimals mismatch: CAL ${calMagnitude}, chain ${chainDecimals}, keeping the previous sub-account`,
        );
        return { untrusted: encodeTokenAccountId(accountId, token), tokenId };
      }

      // An absent or non-numeric balance would otherwise reach BigNumber and
      // produce a NaN sub-account, which renders as a broken amount rather than
      // as an error.
      const balance = new BigNumber(entry.tokenAccountState?.balance?.value);
      if (!balance.isFinite()) {
        context.logger(
          "concordium-sync",
          `PLT ${tokenId} has an unusable balance, keeping the previous sub-account`,
        );
        return { untrusted: encodeTokenAccountId(accountId, token), tokenId };
      }

      return { entry, token, tokenId, balance };
    },
  ).catch((error: unknown) => {
    context.logger("concordium-sync", "PLT metadata lookup failed, keeping known tokens", {
      error,
    });
    return undefined;
  });
}

/**
 * Turns the resolved entries into the sub-accounts and per-token state one sync
 * produces, plus the ids `mergeSubAccounts` must keep despite building none.
 */
function absorbEntries(
  context: ConcordiumContext,
  {
    resolved,
    accountId,
    pltOperations,
    initialAccount,
  }: {
    resolved: ResolvedEntry[];
    accountId: AccountId;
    pltOperations: RawOperation[];
    initialAccount: ConcordiumAccount | undefined;
  },
): {
  newSubAccounts: TokenAccount[];
  tokens: Record<string, ConcordiumTokenResources>;
  keepIds: Set<string>;
} {
  const newSubAccounts: TokenAccount[] = [];
  const tokens: Record<string, ConcordiumTokenResources> = {};
  const keepIds = new Set<string>();
  const seenIds = new Set<TokenAccountId>();

  for (const item of resolved) {
    if (!item) continue;

    if ("untrusted" in item) {
      keepIds.add(item.untrusted);

      // The sub-account survives through `keepIds`, but the resources map is
      // rebuilt wholesale, so its prior entry has to be carried over with it.
      // Otherwise the send path sees a visible token with no transferStatus.
      const priorState = initialAccount?.concordiumResources?.tokens?.[item.tokenId];
      if (priorState) tokens[item.tokenId] = priorState;
      continue;
    }

    const { entry, token, tokenId, balance } = item;
    const subAccountId = encodeTokenAccountId(accountId, token);

    // A duplicate id would otherwise produce two sub-accounts for one token,
    // which the merge cannot reconcile. Only a malformed snapshot can cause it.
    if (seenIds.has(subAccountId)) {
      context.logger(
        "concordium-sync",
        `PLT ${tokenId} appears more than once, ignoring the repeat`,
      );
      continue;
    }
    seenIds.add(subAccountId);

    newSubAccounts.push(
      buildTokenAccount(
        subAccountId,
        accountId,
        token,
        balance,
        // Through `mergeOps` so a fresh sub-account is deduped and ordered the
        // same way an existing one is when this sync's operations reach it.
        mergeOps([], operationsForToken(context, pltOperations, tokenId, token, subAccountId)),
      ),
    );

    const paused = readPaused(entry);
    tokens[tokenId] = {
      transferStatus: resolveTransferStatus(entry),
      ...(paused === undefined ? {} : { paused }),
    };
  }

  return { newSubAccounts, tokens, keepIds };
}

/**
 * Reports that this sync fetched PLT transfers it could not place on a
 * sub-account. The caller invalidates the stored `syncHash` on it, because the
 * parent fee operations are kept either way: the watermark moves past those
 * blocks and an incremental sync would never read them again.
 */
function unattributed(pltOperations: RawOperation[]): { unattributedOperations?: true } {
  return pltOperations.length > 0 ? { unattributedOperations: true } : {};
}

/**
 * Builds the token sub-accounts and the per-token state for one sync.
 *
 * Only an actual array is authoritative enough to drop a token the account no
 * longer holds. Anything else preserves, because the absent list is reachable
 * on an HTTP 200: `getAccountBalance` performs no runtime validation, so a
 * response omitting `accountTokens` satisfies the declared type while carrying
 * nothing, and reading that as empty would delete every sub-account and its
 * operations.
 */
export async function resolveTokenSubAccounts(
  context: ConcordiumContext,
  {
    enableTokens,
    currencyId,
    accountId,
    accountTokens,
    initialAccount,
    pltOperations = [],
    blacklistedTokenIds = [],
    refetchAll = false,
    calLookupConcurrency,
  }: {
    enableTokens: boolean;
    currencyId: string;
    accountId: AccountId;
    accountTokens: PltAccountToken[] | undefined;
    initialAccount: ConcordiumAccount | undefined;
    pltOperations?: RawOperation[];
    blacklistedTokenIds?: string[];
    refetchAll?: boolean;
    /** Validated here, so a bad value fails only the syncs that look tokens up. */
    calLookupConcurrency: unknown;
  },
): Promise<ResolvedTokens> {
  if (!enableTokens) {
    return { kind: "cleared" };
  }

  if (!Array.isArray(accountTokens)) {
    context.logger(
      "concordium-sync",
      "PLT token list absent from the balance response, keeping known tokens",
    );
    return { kind: "unchanged", ...unattributed(pltOperations) };
  }

  const resolved = await resolveEntries(context, {
    accountTokens,
    currencyId,
    accountId,
    blacklistedTokenIds,
    // A batch of zero would look up nothing and drop every stored token.
    calLookupConcurrency: positiveInt("tokens.calLookupConcurrency", calLookupConcurrency),
  });

  // A CAL query error rejects rather than returning undefined, and one rejection
  // fails the whole batch. `getAccountShape` only logs and rethrows, so letting
  // it escape would discard an already-fetched CCD sync because a secondary
  // metadata service was down.
  if (resolved === undefined) {
    return { kind: "unchanged", ...unattributed(pltOperations) };
  }

  const { newSubAccounts, tokens, keepIds } = absorbEntries(context, {
    resolved,
    accountId,
    pltOperations,
    initialAccount,
  });

  // Asked of the entries rather than of `resolved`, which reports the same
  // `undefined` for an uncurated or blacklisted token. Those are ordinary and
  // are already covered by the CAL and blacklist inputs to `getSyncHash`, so
  // treating them as unattributed would re-read the whole history every sync
  // for as long as the account holds one.
  const unreadableEntry = accountTokens.some(entry => !isUsableEntry(entry));

  return {
    kind: "resolved",
    subAccounts: mergeSubAccounts(initialAccount?.subAccounts, newSubAccounts, keepIds, refetchAll),
    tokens,
    ...(unreadableEntry ? unattributed(pltOperations) : {}),
  };
}

/**
 * The amount a PLT transfer will carry. Under `useAllAmount` that is the
 * sub-account's balance, since `transaction.amount` is zero in that case.
 *
 * Shared by pricing and validation so the two cannot encode different payloads.
 */
export function effectivePltAmount(subAccount: TokenAccount, transaction: Transaction): bigint {
  const amount = transaction.useAllAmount ? subAccount.spendableBalance : transaction.amount;
  return BigInt(amount.toFixed(0));
}
