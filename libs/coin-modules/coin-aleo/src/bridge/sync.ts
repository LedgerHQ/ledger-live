import BigNumber from "bignumber.js";
import {
  type AccountShapeInfo,
  type GetAccountShapeStream,
  makeSync,
  mergeOps,
} from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { getSyncHash } from "@ledgerhq/ledger-wallet-framework/account";
import { encodeAccountId } from "@ledgerhq/ledger-wallet-framework/account/accountId";
import { log } from "@ledgerhq/logs";
import { concat, merge, Observable, of } from "rxjs";
import { concatMap } from "rxjs/operators";
import type { TokenCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import { SyncConfig, SYNC_TYPE_SHIELDED, SYNC_TYPE_TRANSPARENT } from "@ledgerhq/types-live";
import type { Operation, TokenAccount } from "@ledgerhq/types-live";
import { promiseAllBatched } from "@ledgerhq/coin-module-framework/promises";
import { apiClient } from "../network/api";
import invariant from "invariant";
import { AleoApiConfigurationResetError } from "../errors";
import { lastBlock } from "../logic";
import { aleoAccountBalances } from "./accountBalances";
import { getPublicBalance } from "../logic/getPublicBalance";
import {
  extractViewKey,
  isProvableApiConfigured,
  isRecordScannerReady,
  isStakingOperation,
  splitPrivateAndPublicOperations,
  resolveConfig,
  sumStakedBalance,
  toStakingResources,
} from "../logic/utils";
import { listOperations } from "./listOperations";
import { getCalTokens } from "./utils";
import { aleoPrivateSyncProgress$ } from "./privateSyncProgress";
import {
  accessProvableApi,
  fetchAllOwnedRecords,
  getStakingPosition,
  patchPublicOperations,
} from "../network/utils";
import {
  PROGRESS_AFTER_SCANNER,
  PROGRESS_AFTER_LIST_OPS,
  PROGRESS_AFTER_PARSING_RECORDS,
  PROGRESS_DONE,
  TOKEN_RECORD_NAME,
} from "../constants";
import type {
  AleoAccount,
  AleoResources,
  AleoStakingResources,
  AleoOperation,
  AleoUnspentRecord,
  Transaction as AleoTransaction,
  AleoPrivateRecord,
} from "../types";
import { getPrivateBalance } from "../logic/getPrivateBalance";
import { listPrivateOperations } from "./listPrivateOperations";
import {
  attachPrivateTokenOpsToParent,
  buildSubAccountsFromPrivateRecords,
  filterHistoryRecords,
  isOutgoingTokenRecord,
  patchTokenSubAccountOps,
  resolveTokenSubAccounts,
} from "./tokens";

const privateSyncInFlight = new Set<string>();

/**
 * Performs the public (transparent) portion of the Aleo account sync.
 *
 * Retrieves public operations, transparent balance and block height. When a
 * private sync is not scheduled this result also preserves the existing private
 * operations from the previous cycle so that the account remains complete.
 */
export async function performPublicSync(
  info: AccountShapeInfo<AleoAccount>,
  syncConfig: SyncConfig,
): Promise<Partial<AleoAccount>> {
  const { initialAccount, address, derivationMode, currency } = info;
  const viewKey = initialAccount ? extractViewKey(initialAccount) : undefined;

  const ledgerAccountId = encodeAccountId({
    type: "js",
    version: "2",
    currencyId: currency.id,
    xpubOrAddress: address,
    derivationMode,
    ...(viewKey && { customData: viewKey }),
  });
  const config = resolveConfig(currency.id);

  const [balances, latestBlock, stakingPosition] = await Promise.all([
    getPublicBalance(config, address),
    lastBlock(config),
    config.enableStaking ? getStakingPosition(config, address) : undefined,
  ]);

  const blockHeight = latestBlock?.height ?? initialAccount?.blockHeight ?? 0;
  const nativeBalance = balances.find(b => b.asset.type === "native")?.value ?? BigInt(0);
  const transparentBalance = new BigNumber(nativeBalance.toString());

  // Migration: if tokens were never synced (legacy account) or were previously disabled,
  // reset the cursor to 0 so the full history is re-fetched and all operations get
  // program id populated in a single pass — no extra network call needed.
  const { hasMigratedPublicTokens, hasMigratedStaking } = initialAccount?.aleoResources ?? {};
  const isTokenMigrationRequired = config.enableTokens && hasMigratedPublicTokens !== true;

  // Sync hash tracks CAL + blacklist; only meaningful when tokens are enabled.
  // When disabled, preserve the stored hash so CAL changes don't trigger unnecessary full re-syncs.
  const syncHash = config.enableTokens
    ? await getSyncHash(currency.id, syncConfig.blacklistedTokenIds)
    : initialAccount?.syncHash;
  const shouldSyncFromScratch = !initialAccount || syncHash !== initialAccount?.syncHash;

  const allOldOperations = (
    shouldSyncFromScratch ? [] : (initialAccount?.operations ?? [])
  ) as AleoOperation[];

  // Keep public and private ops separate so each cursor is derived from the correct op type.
  // Mixing them risks using a private op's blockHeight as the public sync cursor.
  const [oldPrivateOps, oldPublicOpsRaw] = splitPrivateAndPublicOperations(allOldOperations) as [
    AleoOperation[],
    AleoOperation[],
  ];

  // While staking is off the cached staking rows are dropped and the marker cleared, yet the
  // cursor stays past the history that drop removed. Turning staking back on has to rewind it
  // to 0, or that history is never fetched again.
  const isStakingMigrationRequired = config.enableStaking && hasMigratedStaking !== true;
  const shouldKeepCachedStakingOps = config.enableStaking && hasMigratedStaking === true;

  const oldPublicOps = shouldKeepCachedStakingOps
    ? oldPublicOpsRaw
    : oldPublicOpsRaw.filter(op => !isStakingOperation(op));

  const lastBlockHeight =
    shouldSyncFromScratch || isTokenMigrationRequired || isStakingMigrationRequired
      ? 0
      : (oldPublicOps[0]?.blockHeight ?? 0);

  const latestAccountPublicOperations = await listOperations({
    config,
    currencyId: currency.id,
    address,
    ledgerAccountId,
    options: {
      minHeight: 0,
      order: "asc",
      ...(lastBlockHeight > 0 && { cursor: lastBlockHeight.toString() }),
    },
  });

  // sort by date desc
  latestAccountPublicOperations.operations.sort((a, b) => b.date.getTime() - a.date.getTime());
  latestAccountPublicOperations.tokenOperations.sort((a, b) => b.date.getTime() - a.date.getTime());

  // Already-patched ops have modified senders/recipients that differ from raw API data.
  // Filter them from the incoming ops — mergeOps then simply keeps the patched version
  // from oldPublicOps untouched, and no patch-restoration pass is needed.
  const patchedOpIds = new Set(oldPublicOps.filter(op => op.extra?.patched).map(op => op.id));

  const filteredLatestPublicOperations = latestAccountPublicOperations.operations.filter(
    op => !patchedOpIds.has(op.id),
  );

  const publicOperations = shouldSyncFromScratch
    ? latestAccountPublicOperations.operations
    : (mergeOps(oldPublicOps, filteredLatestPublicOperations) as AleoOperation[]);

  // Empty when shouldSyncFromScratch = true because allOldOperations is reset above.
  // Private ops for removed CAL tokens are cleared this way; private sync rebuilds
  // the rest from scratch on the next emission.
  const preservedPrivateOps = oldPrivateOps;

  const preservedPrivateBalance = initialAccount?.aleoResources?.privateBalance ?? null;
  const stakingResources = stakingPosition ? toStakingResources(stakingPosition) : {};
  // Bonded and unbonding funds are owned by the account but cannot be spent until they are
  // unbonded and claimed, so they count towards `balance` but not `spendableBalance`.
  const liquidBalance = transparentBalance.plus(preservedPrivateBalance ?? 0);
  const totalBalance = liquidBalance.plus(sumStakedBalance(stakingResources));

  // Same reasoning as filteredLatestPublicOperations: patched token sub-account ops have
  // modified senders/recipients that differ from raw API data. sameOp detects the difference
  // and mergeOps replaces the patched version with the fresh one. Filter them out so
  // mergeSubAccounts keeps the patched version from the previous cycle untouched.
  const oldSubAccounts = initialAccount?.subAccounts ?? [];
  const patchedTokenOpIds = new Set(
    oldSubAccounts
      .flatMap(subAccount => subAccount.operations as AleoOperation[])
      .filter(op => op.extra?.patched)
      .map(op => op.id),
  );
  const filteredTokenOperations = shouldSyncFromScratch
    ? latestAccountPublicOperations.tokenOperations
    : latestAccountPublicOperations.tokenOperations.filter(op => !patchedTokenOpIds.has(op.id));

  // Sub-accounts are derived from freshly fetched token operations.
  const { updatedCoinOperations: updatedPublicOperations, subAccounts } =
    await resolveTokenSubAccounts({
      enableTokens: config.enableTokens,
      config,
      address,
      ledgerAccountId,
      publicOperations,
      tokenOperations: filteredTokenOperations,
      calTokens: latestAccountPublicOperations.calTokens,
      shouldSyncFromScratch,
      initialAccount,
    });

  const operations = [...updatedPublicOperations, ...preservedPrivateOps].sort(
    (a, b) => b.date.getTime() - a.date.getTime(),
  );

  return {
    type: "Account",
    id: ledgerAccountId,
    balance: totalBalance,
    spendableBalance: liquidBalance,
    blockHeight,
    operations,
    operationsCount: operations.length,
    subAccounts,
    lastSyncDate: new Date(),
    syncHash,
    aleoResources: {
      transparentBalance,
      provableApi: initialAccount?.aleoResources?.provableApi ?? null,
      privateBalance: preservedPrivateBalance,
      unspentPrivateRecords: initialAccount?.aleoResources?.unspentPrivateRecords ?? null,
      lastPrivateSyncDate: initialAccount?.aleoResources?.lastPrivateSyncDate ?? null,
      ...stakingResources,
      ...(config.enableTokens && { hasMigratedPublicTokens: true }),
      ...(config.enableStaking && { hasMigratedStaking: true }),
    },
  };
}

export async function tagRejectedBroadcasts(
  info: AccountShapeInfo<AleoAccount>,
  shape: Partial<AleoAccount>,
): Promise<Partial<AleoAccount>> {
  const operations = shape.operations as AleoOperation[] | undefined;
  if (!operations) return shape;

  const listedHashes = new Set(operations.map(op => op.hash));

  const pendingOperations = [
    ...(info.initialAccount?.pendingOperations ?? []),
    ...(info.initialAccount?.subAccounts ?? []).flatMap(sa => sa.pendingOperations),
  ];
  const unlistedHashes = new Set(
    pendingOperations.map(op => op.hash).filter(hash => !listedHashes.has(hash)),
  );
  if (unlistedHashes.size === 0) return shape;

  const config = resolveConfig(info.currency.id);

  const broadcastHashByConfirmedHash = new Map<string, string>();
  await promiseAllBatched(4, [...unlistedHashes], async hash => {
    try {
      const { id } = await apiClient.getTransactionById(config, hash);
      if (id !== hash) broadcastHashByConfirmedHash.set(id, hash);
    } catch (error) {
      log("aleo/tagRejectedBroadcasts", `Pending transaction ${hash} lookup failed`, { error });
    }
  });

  if (broadcastHashByConfirmedHash.size === 0) return shape;

  return {
    ...shape,
    operations: operations.map(op => {
      const broadcastHash = broadcastHashByConfirmedHash.get(op.hash);

      return broadcastHash ? { ...op, extra: { ...op.extra, broadcastHash } } : op;
    }),
  };
}

export function createPublicSyncObservable(
  info: AccountShapeInfo<AleoAccount>,
  syncConfig: SyncConfig,
): Observable<Partial<AleoAccount>> {
  const currencyId = info.currency.id;
  log("aleo/createPublicSyncObservable", `Initiating public sync for ${currencyId}`);
  return new Observable<Partial<AleoAccount>>(subscriber => {
    performPublicSync(info, syncConfig)
      .then(result => tagRejectedBroadcasts(info, result))
      .then(result => {
        log("aleo/createPublicSyncObservable", `Public sync completed for ${currencyId}`, {
          blockHeight: result.blockHeight,
          operationsCount: result.operationsCount,
        });
        subscriber.next(result);
        subscriber.complete();
      })
      .catch(err => {
        log("aleo/createPublicSyncObservable", `Public sync error for ${currencyId}`, {
          error: err.message,
        });
        subscriber.error(err);
      });
  });
}

/**
 * Performs the private sync for an Aleo account.
 *
 * @param currentPublicOps - The public operations from the current sync cycle
 *   (returned by performPublicSync). These are passed instead of being
 *   re-derived from initialAccount so that patchPublicOperations works against
 *   freshly-fetched data rather than the previous cycle's state.
 * @param freshTransparentBalance - The transparent balance from the current
 *   public sync cycle. Used to compute the correct total balance.
 * @param freshStakingPosition - The staking fields fetched by the current public
 *   sync cycle. The combined-sync emission spreads the private shape last, so it
 *   must carry the fresh staking values or it would clobber them with the stale
 *   initialAccount ones — same reasoning as freshTransparentBalance.
 */
export async function performPrivateSync({
  info,
  syncConfig: _syncConfig,
  currentPublicOps,
  freshTransparentBalance,
  freshStakingPosition,
  onProgress,
  signal,
  publicSubAccounts,
  freshSyncHash,
}: {
  info: AccountShapeInfo<AleoAccount>;
  syncConfig: SyncConfig;
  currentPublicOps: AleoOperation[];
  freshTransparentBalance?: BigNumber;
  freshStakingPosition?: AleoStakingResources;
  onProgress?: (progress: number) => void;
  signal?: AbortSignal;
  publicSubAccounts?: TokenAccount[];
  freshSyncHash?: string;
}): Promise<Partial<AleoAccount> | null> {
  const { initialAccount, address, derivationMode, currency } = info;
  invariant(initialAccount, "aleo: performPrivateSync requires initialAccount");

  const viewKey = extractViewKey(initialAccount);
  const config = resolveConfig(currency.id);

  const provableApi = await accessProvableApi({
    config,
    viewKey,
    provableApi: initialAccount.aleoResources?.provableApi ?? null,
  }).catch(err => {
    log("aleo/sync", "Error while configuring record scanner API access", {
      err,
      address,
      hasApiConfigured: !!initialAccount.aleoResources?.provableApi,
    });

    // this error means that the current provableApi configuration is invalid and needs to be reset
    if ((err as { name?: string })?.name === "AleoApiConfigurationResetError") {
      throw err;
    }

    // for other errors (e.g. network issues) optimistically assume the existing provableApi is still valid
    // so the sync can be retried without forcing a new registration immediately
    if (initialAccount.aleoResources?.provableApi) {
      return initialAccount.aleoResources.provableApi;
    }

    throw err;
  });

  const freshScannerStatus = provableApi?.scannerStatus;

  if (!isProvableApiConfigured(provableApi)) {
    throw new AleoApiConfigurationResetError();
  }

  signal?.throwIfAborted();

  if (!isRecordScannerReady(provableApi)) {
    if (onProgress) {
      const scannerPct = freshScannerStatus?.percentage ?? 0;
      onProgress(Math.round(scannerPct * (PROGRESS_AFTER_SCANNER / 100)));
    }
    return null;
  }

  const ledgerAccountId = encodeAccountId({
    type: "js",
    version: "2",
    currencyId: currency.id,
    xpubOrAddress: address,
    derivationMode,
    customData: viewKey,
  });

  const latestBlock = await lastBlock(config);
  const blockHeight = latestBlock?.height ?? initialAccount?.blockHeight ?? 0;

  // When the public sync ran from scratch (e.g. CAL change), reset private cursor to 0
  // so all records are re-fetched and patchPublicOperations can re-patch the full history.
  // Without this, only incremental records are available and older ops lose their patching.
  // freshSyncHash being defined means this is a chained public→private run (not standalone).
  const publicSyncWasFromScratch =
    freshSyncHash !== undefined && freshSyncHash !== initialAccount.syncHash;
  // Not `freshSyncHash`: that is only a fresh value while tokens are enabled, and is otherwise
  // the stored hash — undefined on an account that never had one.
  const publicSyncRanThisCycle = freshTransparentBalance !== undefined;

  // The migration itself runs in the public sync, so only a chained run may report it happened.
  // Staking being off has to clear the marker, since this run strips the cached staking rows:
  // keeping it would let a later re-enable skip the migration and never re-fetch them.
  const hasMigratedStaking =
    config.enableStaking &&
    (publicSyncRanThisCycle || initialAccount.aleoResources?.hasMigratedStaking === true);
  const allOldOperations = publicSyncWasFromScratch ? [] : (initialAccount.operations ?? []);
  const [oldPrivateOps] = splitPrivateAndPublicOperations(allOldOperations);
  const lastPrivateBlockHeight = publicSyncWasFromScratch
    ? 0
    : (oldPrivateOps[0]?.blockHeight ?? 0);

  const hasMigratedPrivateTokens = initialAccount.aleoResources?.hasMigratedPrivateTokens ?? false;
  const tokenSyncStartHeight =
    config.enableTokens && hasMigratedPrivateTokens ? lastPrivateBlockHeight : 0;

  const [
    rawNewNativePrivateRecords,
    rawUnspentNativePrivateRecords,
    rawTokenPrivateRecords,
    rawUnspentTokenRecords,
  ] = await Promise.all([
    fetchAllOwnedRecords({
      config,
      uuid: provableApi.uuid,
      start: lastPrivateBlockHeight,
      ...(signal && { signal }),
    }),
    fetchAllOwnedRecords({
      config,
      uuid: provableApi.uuid,
      unspent: true,
      ...(signal && { signal }),
    }),
    config.enableTokens
      ? fetchAllOwnedRecords({
          config,
          uuid: provableApi.uuid,
          start: tokenSyncStartHeight,
          // empty arrays opt out of the credits.aleo-only filter, returning records for all programs
          programs: [],
          functions: [],
          ...(signal && { signal }),
        })
      : Promise.resolve([]),
    config.enableTokens
      ? fetchAllOwnedRecords({
          config,
          uuid: provableApi.uuid,
          unspent: true,
          // empty arrays opt out of the credits.aleo-only filter, returning records for all programs
          programs: [],
          functions: [],
          ...(signal && { signal }),
        })
      : Promise.resolve([]),
  ]);

  signal?.throwIfAborted();

  // Emits PROGRESS_AFTER_SCANNER% progress when all records are fetched
  onProgress?.(PROGRESS_AFTER_SCANNER);

  const calTokens = config.enableTokens
    ? await getCalTokens({
        currencyId: currency.id,
        programNames: [...rawTokenPrivateRecords, ...rawUnspentTokenRecords]
          .filter(record => record.record_name.toLowerCase() === TOKEN_RECORD_NAME.toLowerCase())
          .map(record => record.program_name),
      })
    : new Map<string, TokenCurrency>();

  const isCalToken = (record: AleoPrivateRecord) => calTokens.has(record.program_name);
  const calTokenRecords = rawTokenPrivateRecords.filter(isCalToken);
  const unspentCalTokenRecords = rawUnspentTokenRecords.filter(isCalToken);
  // used only to calculate consumed record tags; spent records should be already cleared from scanner
  const newCalTokenRecords = calTokenRecords.filter(
    record => record.block_height >= tokenSyncStartHeight,
  );

  const knownTransactionIds = new Set([
    ...[...currentPublicOps, ...oldPrivateOps.filter(op => op.type !== "FEES")].map(op => op.hash),
    ...filterHistoryRecords(calTokenRecords)
      .filter(record => isOutgoingTokenRecord(record, address))
      .map(record => record.transaction_id.trim()),
  ]);

  signal?.throwIfAborted();

  const [latestAccountPrivateOperations, patchedPublicOperations] = await Promise.all([
    listPrivateOperations({
      config,
      viewKey,
      address,
      ledgerAccountId,
      privateRecords: rawNewNativePrivateRecords,
      knownTransactionIds,
      ...(calTokenRecords.length > 0 && { tokenRecords: newCalTokenRecords }),
      ...(onProgress
        ? {
            onProgress: (completed: number, total: number) =>
              onProgress(
                PROGRESS_AFTER_SCANNER +
                  Math.round(
                    (completed / total) * (PROGRESS_AFTER_LIST_OPS - PROGRESS_AFTER_SCANNER),
                  ),
              ),
          }
        : {}),
      ...(signal && { signal }),
    }),
    patchPublicOperations({
      config,
      publicOperations: currentPublicOps,
      privateRecords: rawNewNativePrivateRecords,
      address,
      ledgerAccountId,
      viewKey,
    }),
  ]);

  // Record scanner API may return already-spent records even with "unspent: true" filter.
  // This is confirmed and expected behavior for now - scanner relies on two processes that can lag behind each other.
  // The workaround is to remove records whose tags appear as inputs in currently processed transactions.
  // Records spent before are expected to have been cleared from the scanner by then.
  const filteredUnspentRecords = rawUnspentNativePrivateRecords.filter(
    record => !latestAccountPrivateOperations.consumedRecordTags.has(record.tag),
  );

  // Unspent token records fetched separately (token programs are not returned by the
  // unfiltered unspent fetch). Apply the same consumed-tag filter as native credits.
  const filteredUnspentTokenRecords = unspentCalTokenRecords.filter(
    record => !latestAccountPrivateOperations.consumedRecordTags.has(record.tag),
  );

  signal?.throwIfAborted();

  const privateBalanceResult = await getPrivateBalance({
    config,
    viewKey,
    privateRecords: filteredUnspentRecords,
    oldUnspentRecords: initialAccount.aleoResources?.unspentPrivateRecords ?? [],
    ...(onProgress
      ? {
          onProgress: (completed: number, total: number) =>
            onProgress(
              PROGRESS_AFTER_LIST_OPS +
                Math.round((completed / total) * PROGRESS_AFTER_PARSING_RECORDS),
            ),
        }
      : {}),
    ...(signal && { signal }),
  });
  const privateBalance = privateBalanceResult.balance;
  const unspentPrivateRecords: AleoUnspentRecord[] = privateBalanceResult.unspentRecords;

  // merge old and new private operations — same incremental pattern as public ops;
  // deduplication is by operation id (encodeOperationId(accountId, txHash, type))
  const privateOperations = mergeOps(oldPrivateOps, latestAccountPrivateOperations.operations);

  let operations = [...patchedPublicOperations, ...(privateOperations as AleoOperation[])].sort(
    (a, b) => b.date.getTime() - a.date.getTime(),
  );

  // Use the transparent balance from the current public sync cycle when supplied,
  // otherwise fall back to what the account last recorded.
  const transparentBalance =
    freshTransparentBalance ?? initialAccount.aleoResources?.transparentBalance ?? new BigNumber(0);

  const stakingSource = freshStakingPosition ?? initialAccount.aleoResources;
  const stakingResources =
    config.enableStaking && BigNumber.isBigNumber(stakingSource?.bondedBalance)
      ? toStakingResources(stakingSource)
      : {};
  const liquidBalance = transparentBalance.plus(privateBalance);
  const totalBalance = liquidBalance.plus(sumStakedBalance(stakingResources));

  log("aleo/performPrivateSync", "Private sync completed", {
    ledgerAccountId,
    privateOpsCount: latestAccountPrivateOperations.operations.length,
    patchedPublicOpsCount: patchedPublicOperations.length,
    privateBalance: privateBalance.toString(),
  });

  let subAccounts: TokenAccount[] = [];
  if (config.enableTokens) {
    const baseSubAccounts = publicSubAccounts ?? initialAccount.subAccounts ?? [];

    const { subAccounts: tokenSubAccounts, privateTokenOpsByAccountId } =
      await buildSubAccountsFromPrivateRecords({
        config,
        ledgerAccountId,
        allPrivateRecords: calTokenRecords,
        unspentPrivateRecords: filteredUnspentTokenRecords,
        baseSubAccounts,
        viewKey,
        address,
        calTokens,
      });

    subAccounts = patchTokenSubAccountOps(tokenSubAccounts);

    operations = attachPrivateTokenOpsToParent({
      operations,
      privateTokenOpsByAccountId,
      ledgerAccountId,
      address,
    }).sort((a, b) => b.date.getTime() - a.date.getTime());
  }

  const finalOperations = operations.filter(op => {
    const isTokenOp = (op.subOperations ?? []).length > 0;
    if (isTokenOp && !config.enableTokens) return false;
    if (isStakingOperation(op) && !config.enableStaking) return false;
    return true;
  });

  onProgress?.(PROGRESS_DONE);

  return {
    type: "Account",
    id: ledgerAccountId,
    balance: totalBalance,
    spendableBalance: liquidBalance,
    blockHeight,
    operations: finalOperations,
    operationsCount: finalOperations.length,
    lastSyncDate: initialAccount?.lastSyncDate,
    subAccounts,
    syncHash: freshSyncHash ?? initialAccount?.syncHash,
    aleoResources: {
      transparentBalance,
      provableApi,
      privateBalance,
      unspentPrivateRecords,
      lastPrivateSyncDate: new Date(),
      ...stakingResources,
      ...(config.enableTokens && {
        hasMigratedPublicTokens: true,
        hasMigratedPrivateTokens: true,
      }),
      ...(hasMigratedStaking && { hasMigratedStaking: true }),
    },
  };
}

export function createPrivateSyncObservable(
  info: AccountShapeInfo<AleoAccount>,
  syncConfig: SyncConfig,
  publicOps: AleoOperation[],
  freshTransparentBalance?: BigNumber,
  publicSubAccounts?: TokenAccount[],
  freshSyncHash?: string,
  freshStakingPosition?: AleoStakingResources,
): Observable<Partial<AleoAccount>> {
  const { initialAccount } = info;
  const currencyId = info.currency.id;
  const lockKey = `${info.currency.id}:${info.address}`;
  log("aleo/createPrivateSyncObservable", `Initiating private sync for ${currencyId}`);
  return new Observable<Partial<AleoAccount>>(subscriber => {
    if (privateSyncInFlight.has(lockKey)) {
      log(
        "aleo/createPrivateSyncObservable",
        `Private sync already in flight for ${currencyId}, skipping duplicate`,
      );
      subscriber.complete();
      return;
    }
    privateSyncInFlight.add(lockKey);
    const releaseLock = () => privateSyncInFlight.delete(lockKey);

    const controller = new AbortController();

    const accountId = initialAccount?.id;
    const onProgress = accountId
      ? (progress: number) => {
          aleoPrivateSyncProgress$.next({ accountId, progress });
        }
      : undefined;

    performPrivateSync({
      info,
      syncConfig,
      currentPublicOps: publicOps,
      signal: controller.signal,
      ...(freshTransparentBalance !== undefined && { freshTransparentBalance }),
      ...(freshStakingPosition !== undefined && { freshStakingPosition }),
      ...(onProgress !== undefined && { onProgress }),
      ...(publicSubAccounts !== undefined && { publicSubAccounts }),
      ...(freshSyncHash !== undefined && { freshSyncHash }),
    })
      .then(result => result && tagRejectedBroadcasts(info, result))
      .then(result => {
        releaseLock();
        if (result) {
          log("aleo/createPrivateSyncObservable", `Private sync completed for ${currencyId}`, {
            operationsCount: result.operationsCount,
          });
          subscriber.next(result);
        } else {
          log(
            "aleo/createPrivateSyncObservable",
            `Private sync skipped for ${currencyId} — provableApi not ready`,
          );
        }
        subscriber.complete();
      })
      .catch(err => {
        releaseLock();

        if (
          (err as { name?: string })?.name === "AleoApiConfigurationResetError" &&
          initialAccount?.aleoResources
        ) {
          // set `provableApi` to null before surfacing the error so the next sync cycle starts fresh re-registration
          subscriber.next({
            operations: initialAccount.operations,
            operationsCount: initialAccount.operationsCount,
            lastSyncDate: initialAccount.lastSyncDate,
            aleoResources: {
              ...initialAccount.aleoResources,
              provableApi: null,
            },
          });
        }

        if (err instanceof Error && err.name === "AbortError") {
          log("aleo/createPrivateSyncObservable", `Private sync aborted for ${currencyId}`);
          subscriber.complete();
          return;
        }
        log("aleo/createPrivateSyncObservable", `Private sync error for ${currencyId}`, {
          error: err.message,
        });
        subscriber.error(err);
      });

    return () => {
      controller.abort();
      releaseLock();
    };
  });
}

/**
 * Builds the list of sync observables to run based on syncConfig.syncType.
 *
 * When both public and private syncs are requested the two are chained
 * sequentially (public → private) so that private sync always receives
 * up-to-date public operations for patching.
 *
 * When only one sync type is requested a single observable is returned for
 * that type.
 *
 * Background combined syncs (public + private) only include the private step
 * if the account has been privately synced at least once before
 * (`lastPrivateSyncDate` is set).
 */
export function buildSyncObservables(
  info: AccountShapeInfo<AleoAccount>,
  syncConfig: SyncConfig,
): { syncs: Observable<Partial<AleoAccount>>[]; syncType: number } {
  const { initialAccount } = info;
  const syncType = syncConfig.syncType ?? SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED;

  const viewKey = initialAccount ? extractViewKey(initialAccount) : undefined;
  const privateEnabled = !!initialAccount && !!viewKey;

  const isPublicSync = !!(syncType & SYNC_TYPE_TRANSPARENT);
  const isPrivateSync = !!(syncType & SYNC_TYPE_SHIELDED) && privateEnabled;

  const hasPrivateSyncedBefore = !!initialAccount?.aleoResources?.lastPrivateSyncDate;
  const shouldRunPrivate = isPrivateSync && (hasPrivateSyncedBefore || !isPublicSync);

  const syncs: Observable<Partial<AleoAccount>>[] = [];

  if (isPublicSync && shouldRunPrivate) {
    syncs.push(
      createPublicSyncObservable(info, syncConfig).pipe(
        concatMap(publicResult =>
          concat(
            of(publicResult),
            createPrivateSyncObservable(
              info,
              syncConfig,
              // Pass only pure public ops - publicResult.operations also contains preserved
              // private ops from the previous cycle; feeding those into patchPublicOperations
              // would cause them to be re-processed and duplicated in the final result.
              splitPrivateAndPublicOperations(publicResult.operations ?? [])[1] as AleoOperation[],
              publicResult.aleoResources?.transparentBalance,
              publicResult.subAccounts,
              publicResult.syncHash,
              publicResult.aleoResources,
            ),
          ),
        ),
      ),
    );
  } else if (isPublicSync) {
    syncs.push(createPublicSyncObservable(info, syncConfig));
  } else if (shouldRunPrivate) {
    const [, initialPublicOps] = splitPrivateAndPublicOperations(initialAccount?.operations ?? []);
    syncs.push(createPrivateSyncObservable(info, syncConfig, initialPublicOps as AleoOperation[]));
  }

  return { syncs, syncType };
}

export function makeGetAccountShape(): GetAccountShapeStream<AleoAccount> {
  return (info: AccountShapeInfo<AleoAccount>, syncConfig: SyncConfig) =>
    new Observable(o => {
      const { currency } = info;
      const { syncs, syncType } = buildSyncObservables(info, syncConfig);

      if (syncs.length === 0) {
        log("aleo/makeGetAccountShape", `No syncs to perform for ${currency.id}`);
        o.complete();
        return;
      }

      log("aleo/makeGetAccountShape", `Running sync(s) for ${currency.id}`, {
        hasPublic: !!(syncType & SYNC_TYPE_TRANSPARENT),
        hasPrivate: !!(syncType & SYNC_TYPE_SHIELDED),
      });

      const subscription = merge(...syncs).subscribe({
        next: result => o.next(result),
        complete: () => o.complete(),
        error: err => o.error(err),
      });

      return () => subscription.unsubscribe();
    });
}

// A date saved while the clock ran ahead must not win, or it would discard every sync until then.
const validTime = (date: Date | null | undefined) => {
  const time = date?.getTime() ?? 0;
  return time <= Date.now() ? time : 0;
};

const isNewer = (date: Date | null | undefined, than: Date | null | undefined) =>
  validTime(date) > validTime(than);

/**
 * A shape is computed from the snapshot its sync started with, but is applied to `initialAccount`:
 * the account as it is when the shape lands. The private sync runs for minutes and, from the sync
 * button, outside the bridge queue, so a public and a private sync can overlap and each would
 * restore its stale copy of the fields the other one owns. Only public syncs advance `lastSyncDate`
 * and only private ones `lastPrivateSyncDate`, so whichever side `initialAccount` is newer on keeps
 * its fields.
 *
 * Operations, `syncHash` and the migration markers still come from the landing shape: the markers
 * and the hash decide the next sync's cursors, so they must describe the operations stored with them.
 */
function keepNewerSyncFields(initialAccount: AleoAccount, syncedAccount: AleoAccount): AleoAccount {
  const initialResources = initialAccount.aleoResources;
  const syncedResources = syncedAccount.aleoResources;
  if (!initialResources || !syncedResources) return syncedAccount;

  const keepInitialPublic = isNewer(initialAccount.lastSyncDate, syncedAccount.lastSyncDate);
  const keepInitialPrivate = isNewer(
    initialResources.lastPrivateSyncDate,
    syncedResources.lastPrivateSyncDate,
  );
  if (!keepInitialPublic && !keepInitialPrivate) return syncedAccount;

  const aleoResources: AleoResources = {
    ...syncedResources,
    ...(keepInitialPublic && {
      transparentBalance: initialResources.transparentBalance,
      bondedBalance: initialResources.bondedBalance,
      bondedValidator: initialResources.bondedValidator,
      unbondingBalance: initialResources.unbondingBalance,
      unbondingHeight: initialResources.unbondingHeight,
    }),
    ...(keepInitialPrivate && {
      provableApi: initialResources.provableApi,
      privateBalance: initialResources.privateBalance,
      unspentPrivateRecords: initialResources.unspentPrivateRecords,
      lastPrivateSyncDate: initialResources.lastPrivateSyncDate,
    }),
  };
  const liquidBalance = aleoResources.transparentBalance.plus(aleoResources.privateBalance ?? 0);

  return {
    ...syncedAccount,
    balance: liquidBalance.plus(sumStakedBalance(aleoResources)),
    spendableBalance: liquidBalance,
    blockHeight: Math.max(initialAccount.blockHeight, syncedAccount.blockHeight),
    ...(keepInitialPublic && { lastSyncDate: initialAccount.lastSyncDate }),
    aleoResources,
  };
}

/**
 * Aleo doesn't have a per-account transaction nonce, so there is no natural value
 * to assign to `transactionSequenceNumber` on confirmed operations.
 *
 * The framework's `shouldRetainPendingOperation` drops a pending operation when the most recent
 * confirmed operation from the same sender has an equal or higher `transactionSequenceNumber`.
 *
 * Optimistic pending operations are created with increasing sequence numbers via `getNextSequenceNumber`,
 * because without this only one pending operation could be rendered in LW.
 * Confirmed operations lack this field, making the comparison always false and leaving pending operations stuck.
 *
 * Instead pending operations are removed here by matching on operation id:
 * once a confirmed operation with the same id appears in the confirmed list,
 * the corresponding pending operation is no longer needed.
 * A rejected transaction is listed under another hash, so it matches through `extra.broadcastHash`.
 */
function removeConfirmedPendingOperations(synced: AleoAccount): AleoAccount {
  const pendingOperations = synced.pendingOperations ?? [];
  const pendingSubOperations = (synced.subAccounts ?? []).flatMap(sa => sa.pendingOperations ?? []);

  if (pendingOperations.length === 0 && pendingSubOperations.length === 0) {
    return synced;
  }

  const confirmedOperations = [
    ...synced.operations,
    ...(synced.subAccounts ?? []).flatMap(sa => sa.operations),
  ] as AleoOperation[];

  const confirmedIds = new Set(confirmedOperations.map(o => o.id));

  const rejectedBroadcastHashes = new Set(
    confirmedOperations.flatMap(o => o.extra?.broadcastHash ?? []),
  );

  const isPending = (po: Operation) =>
    !confirmedIds.has(po.id) && !rejectedBroadcastHashes.has(po.hash);

  return {
    ...synced,
    pendingOperations: pendingOperations.filter(isPending),
    ...(synced.subAccounts && {
      subAccounts: synced.subAccounts.map(sa => ({
        ...sa,
        pendingOperations: (sa.pendingOperations ?? []).filter(isPending),
      })),
    }),
  };
}

export function postSync(initialAccount: AleoAccount, syncedAccount: AleoAccount): AleoAccount {
  return removeConfirmedPendingOperations(keepNewerSyncFields(initialAccount, syncedAccount));
}

export const sync = makeSync<AleoTransaction, AleoAccount>({
  getAccountShape: makeGetAccountShape(),
  shouldMergeOps: false,
  postSync,
  getAccountBalances: aleoAccountBalances,
});
