import type { Account } from "@ledgerhq/types-live";
import {
  DEFAULT_ACCOUNT_DATA_MAX_AGE,
  type AccountDataSource,
  type AccountTarget,
} from "@domain/api-account-data";
import { AccountDataSourceIdSchema } from "@domain/entity-account-data";
import { getEnv } from "@shared/env";
import type { AccountUUID } from "@domain/entity-account";
import { FullSyncAccountNotFoundError } from "./errors";
import { loadAccountReceiveNoticesForFamily } from "../../coin-modules/registry";
import { toAccountReceive } from "./receive";
import { toAccountBalances } from "./balance";
import { toAccountBalanceHistory } from "./balanceHistory";
import { toAccountOperations } from "./operations";
import { toAccountStaking } from "./staking";
import { toAccountExistence } from "./accountExistence";
import { toAccountGate } from "./accountGate";
import { toAssetGate } from "./assetGate";
import { syncDetached } from "./syncDetached";
import { isFullSyncSupported } from "./supports";
import { syncLegacyAccount, type SyncLegacyAccountOptions } from "./syncLegacyAccount";
import { trackLateOperations } from "./lateOperations";

export type FullSyncHost = Pick<
  SyncLegacyAccountOptions,
  "prepareCurrency" | "updateAccountWithUpdater"
> & {
  /** The legacy account behind an account, if the legacy store holds one. */
  findAccount(accountUUID: AccountUUID): Account | undefined;
  subscribe?(listener: () => void): () => void;
  blacklistedTokenIds?(): string[];
  confirmationsNb?(currency: Account["currency"]): number;
  trackAnalytics?(event: string, properties: Record<string, unknown>): void;
};

export type FullSyncSource = AccountDataSource & {
  /** The account as the store holds it once synced, sharing the sync in flight for it if any. */
  sync(target: AccountTarget): Promise<Account>;
};

const notFound = (accountUUID: AccountUUID) =>
  new FullSyncAccountNotFoundError(`No legacy account in the store for ${accountUUID}`);

/** Every kind from one `AccountBridge.sync()`, the one the background sync runs: the legacy path. `balance`, `accountExistence` and `accountGate` also answer for accounts the store does not hold (discovery candidates). */
export function createFullSyncSource(host: FullSyncHost): FullSyncSource {
  const { subscribe } = host;
  const onLateOperations =
    host.trackAnalytics && trackLateOperations(host.trackAnalytics, "account-data");
  const sync = async ({ accountUUID }: AccountTarget): Promise<Account> => {
    const account = host.findAccount(accountUUID);
    if (!account) throw notFound(accountUUID);
    await syncLegacyAccount(
      account,
      {
        prepareCurrency: host.prepareCurrency,
        updateAccountWithUpdater: host.updateAccountWithUpdater,
        blacklistedTokenIds: host.blacklistedTokenIds?.() ?? [],
        onLateOperations,
      },
      DEFAULT_ACCOUNT_DATA_MAX_AGE,
    );
    const synced = host.findAccount(accountUUID);
    if (!synced) throw notFound(accountUUID);
    return synced;
  };

  // A discovery candidate the store does not hold yet gets one sync kept out of the store.
  const syncHeldOrDetached = (target: AccountTarget): Promise<Account> =>
    host.findAccount(target.accountUUID)
      ? sync(target)
      : syncDetached(
          target.descriptor,
          {
            prepareCurrency: host.prepareCurrency,
            blacklistedTokenIds: host.blacklistedTokenIds?.() ?? [],
          },
          target.signal,
        );

  return {
    id: AccountDataSourceIdSchema.parse("full-sync"),
    concurrency: getEnv("SYNC_MAX_CONCURRENT"),
    supports: isFullSyncSupported,
    subscribe: subscribe && {
      receiveNotices: ({ accountUUID }, onChange) => {
        let previous = host.findAccount(accountUUID);
        return subscribe(() => {
          const current = host.findAccount(accountUUID);
          const operationsChanged =
            previous?.operations !== current?.operations ||
            previous?.pendingOperations !== current?.pendingOperations;
          previous = current;
          if (operationsChanged) onChange();
        });
      },
    },
    // One line per kind, mapping the synced account with its own file.
    read: {
      balance: target => syncHeldOrDetached(target).then(toAccountBalances),
      operations: (target, query) =>
        sync(target).then(account =>
          toAccountOperations(account, query, host.confirmationsNb?.(account.currency)),
        ),
      balanceHistory: (target, query) =>
        sync(target).then(account => toAccountBalanceHistory(account, query)),
      receive: target => sync(target).then(toAccountReceive),
      receiveNotices: async target => {
        const account = host.findAccount(target.accountUUID);
        if (!account) return {};
        const read = await loadAccountReceiveNoticesForFamily(account.currency.family);
        return read?.(account) ?? {};
      },
      accountExistence: target => syncHeldOrDetached(target).then(toAccountExistence),
      accountGate: target => toAccountGate(target, syncHeldOrDetached),
      assetGate: (target, query) => toAssetGate(target, query, sync),
      staking: target => sync(target).then(toAccountStaking),
    },
    sync,
  };
}
