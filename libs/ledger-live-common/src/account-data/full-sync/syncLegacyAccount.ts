import { lastValueFrom } from "rxjs";
import { tap } from "rxjs/operators";
import type { Account } from "@ledgerhq/types-live";
import { getAccountBridge } from "../../bridge";
import { legacySyncConfig } from "../../bridge/syncConfig";

export type SyncLegacyAccountOptions = {
  prepareCurrency(currency: Account["currency"]): Promise<unknown>;
  blacklistedTokenIds: string[];
  /** Applies each update of the sync to the account the store holds. */
  updateAccountWithUpdater(accountId: string, updater: (account: Account) => Account): void;
};

export type SyncLegacyAccountResult = {
  /** The stored account before the first update of the sync, and after its last one. */
  before: Account;
  after: Account;
  /** When this session last saw a sync of the account succeed, before this one. */
  previousSuccessfulSyncAt?: number;
};

const inflight = new Map<string, Promise<SyncLegacyAccountResult | undefined>>();
const completedAt = new Map<string, number>();
const succeededAt = new Map<string, number>();

async function run(
  account: Account,
  { prepareCurrency, blacklistedTokenIds, updateAccountWithUpdater }: SyncLegacyAccountOptions,
): Promise<SyncLegacyAccountResult | undefined> {
  const previousSuccessfulSyncAt = succeededAt.get(account.id);
  let before: Account | undefined;
  let after: Account | undefined;
  const applyAndCapture = (updater: (account: Account) => Account) =>
    updateAccountWithUpdater(account.id, stored => {
      before ??= stored;
      after = updater(stored);
      return after;
    });

  await prepareCurrency(account.currency);
  const bridge = await getAccountBridge(account);
  await lastValueFrom(
    bridge
      .sync(account, legacySyncConfig(account.currency.id, blacklistedTokenIds))
      .pipe(tap(applyAndCapture)),
    { defaultValue: undefined },
  );
  return before && after ? { before, after, previousSuccessfulSyncAt } : undefined;
}

/**
 * Runs the account's `AccountBridge.sync()` into the store, joining the sync in flight for it if any.
 * Skipped, resolving to `undefined`, when a sync of the account completed less than `maxAge` ms ago.
 */
export function syncLegacyAccount(
  account: Account,
  options: SyncLegacyAccountOptions,
  maxAge = 0,
): Promise<SyncLegacyAccountResult | undefined> {
  const running = inflight.get(account.id);
  if (running) return running;
  const completed = completedAt.get(account.id);
  const age = completed === undefined ? undefined : Date.now() - completed;
  if (age !== undefined && age >= 0 && age < maxAge) return Promise.resolve(undefined);
  completedAt.delete(account.id);
  const started = run(account, options)
    .then(result => {
      const now = Date.now();
      completedAt.set(account.id, now);
      succeededAt.set(account.id, now);
      return result;
    })
    .finally(() => inflight.delete(account.id));
  inflight.set(account.id, started);
  return started;
}
