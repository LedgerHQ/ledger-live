import { lastValueFrom } from "rxjs";
import { tap } from "rxjs/operators";
import type { Account, AnyAccountId, AccountId } from "@ledgerhq/types-live";
import { getAccountBridge } from "../../bridge";
import { legacySyncConfig } from "../../bridge/syncConfig";
import { applyAndObserveSettlements } from "./applyAndObserveSettlements";
import { findLateOperations, type LateOperationsEvent } from "./lateOperations";

export type SyncLegacyAccountOptions = {
  prepareCurrency(currency: Account["currency"]): Promise<unknown>;
  blacklistedTokenIds: string[];
  /** Applies each update of the sync to the account the store holds. */
  updateAccountWithUpdater(accountId: AnyAccountId, updater: (account: Account) => Account): void;
  /** Called once when the sync adds operations its previous successful sync missed; callers joining a sync in flight are not called. */
  onLateOperations?(event: LateOperationsEvent): void;
};

const NO_BASELINE = 0;

const inflight = new Map<AccountId, Promise<void>>();
const completedAt = new Map<AccountId, number>();
/** `NO_BASELINE` once a sync updated the store then failed, before any success this session or after a cache clear. */
const succeededAt = new Map<AccountId, number>();

async function run(
  account: Account,
  {
    prepareCurrency,
    blacklistedTokenIds,
    updateAccountWithUpdater,
    onLateOperations,
  }: SyncLegacyAccountOptions,
): Promise<void> {
  let before: Account | undefined;
  let after: Account | undefined;
  const updateAndCapture = (accountId: AnyAccountId, updater: (account: Account) => Account) =>
    updateAccountWithUpdater(accountId, stored => {
      before ??= stored;
      after = updater(stored);
      return after;
    });

  await prepareCurrency(account.currency);
  const bridge = await getAccountBridge(account);
  try {
    await lastValueFrom(
      bridge
        .sync(account, legacySyncConfig(account.currency.id, blacklistedTokenIds))
        .pipe(tap(updater => applyAndObserveSettlements(account.id, updater, updateAndCapture))),
      { defaultValue: undefined },
    );
  } catch (error) {
    const updatedStore = before !== undefined;
    const startedFromClearedCache =
      before !== undefined && !(new Date(before.lastSyncDate).getTime() > 0);
    const noSessionBaselineToKeep = !succeededAt.has(account.id) || startedFromClearedCache;
    if (updatedStore && noSessionBaselineToKeep) succeededAt.set(account.id, NO_BASELINE);
    throw error;
  }

  if (!before || !after || !onLateOperations) return;
  const report = findLateOperations(before, after, {
    previousSuccessfulSyncAt: succeededAt.get(account.id),
  });
  if (report) {
    onLateOperations({
      currencyName: after.currency.name,
      derivationMode: after.derivationMode,
      ...report,
    });
  }
}

/**
 * Runs the account's `AccountBridge.sync()` into the store, joining the sync in flight for it if any.
 * Skipped when a sync of the account completed less than `maxAge` ms ago.
 */
export function syncLegacyAccount(
  account: Account,
  options: SyncLegacyAccountOptions,
  maxAge = 0,
): Promise<void> {
  const running = inflight.get(account.id);
  if (running) return running;
  const completed = completedAt.get(account.id);
  const age = completed === undefined ? undefined : Date.now() - completed;
  if (age !== undefined && age >= 0 && age < maxAge) return Promise.resolve();
  completedAt.delete(account.id);
  const started = run(account, options)
    .then(() => {
      const now = Date.now();
      completedAt.set(account.id, now);
      succeededAt.set(account.id, now);
    })
    .finally(() => inflight.delete(account.id));
  inflight.set(account.id, started);
  return started;
}
