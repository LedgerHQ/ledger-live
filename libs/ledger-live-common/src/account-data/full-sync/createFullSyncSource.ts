import { LegacyDerivationPathSchema } from "@domain/entity-derivation";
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
import { toAccountReceive } from "./receive";
import { toAccountBalances } from "./balance";
import { toAccountBalanceHistory } from "./balanceHistory";
import { toAccountOperations } from "./operations";
import { toAccountStaking } from "./staking";
import { toAccountStatus } from "./accountStatus";
import { toAssetStatus } from "./assetStatus";
import { syncDetached } from "./syncDetached";
import { isFullSyncSupported } from "./supports";
import { syncLegacyAccount, type SyncLegacyAccountOptions } from "./syncLegacyAccount";

export type FullSyncHost = Pick<
  SyncLegacyAccountOptions,
  "prepareCurrency" | "updateAccountWithUpdater"
> & {
  /** The legacy account behind an account, if the legacy store holds one. */
  findAccount(accountUUID: AccountUUID): Account | undefined;
  blacklistedTokenIds?(): string[];
  confirmationsNb?(currency: Account["currency"]): number;
};

export type FullSyncSource = AccountDataSource & {
  /** The account as the store holds it once synced, sharing the sync in flight for it if any. */
  sync(target: AccountTarget): Promise<Account>;
};

const notFound = (accountUUID: AccountUUID) =>
  new FullSyncAccountNotFoundError(`No legacy account in the store for ${accountUUID}`);

/** Reads legacy accounts and shares bridge syncs with the background sync. */
export function createFullSyncSource(host: FullSyncHost): FullSyncSource {
  const sync = async (
    { accountUUID }: AccountTarget,
    account = host.findAccount(accountUUID),
  ): Promise<Account> => {
    if (!account) throw notFound(accountUUID);
    await syncLegacyAccount(
      account,
      {
        prepareCurrency: host.prepareCurrency,
        updateAccountWithUpdater: host.updateAccountWithUpdater,
        blacklistedTokenIds: host.blacklistedTokenIds?.() ?? [],
      },
      DEFAULT_ACCOUNT_DATA_MAX_AGE,
    );
    const synced = host.findAccount(accountUUID);
    if (!synced) throw notFound(accountUUID);
    return synced;
  };

  const readReceive = async (target: AccountTarget) => {
    const held = host.findAccount(target.accountUUID);
    if (!held) throw notFound(target.accountUUID);
    if (
      held.currency.family === "evm" &&
      held.freshAddress &&
      LegacyDerivationPathSchema.safeParse(held.freshAddressPath).success
    ) {
      return toAccountReceive(held);
    }
    return toAccountReceive(await sync(target, held));
  };

  const readAccountStatus = async (target: AccountTarget) => {
    const held = host.findAccount(target.accountUUID);
    if (held?.currency.family === "evm" && held.used) return toAccountStatus(held);
    const account = held
      ? await sync(target, held)
      : await syncDetached(
          target.descriptor,
          {
            prepareCurrency: host.prepareCurrency,
            blacklistedTokenIds: host.blacklistedTokenIds?.() ?? [],
          },
          target.signal,
        );
    return toAccountStatus(account);
  };

  return {
    id: AccountDataSourceIdSchema.parse("full-sync"),
    concurrency: getEnv("SYNC_MAX_CONCURRENT"),
    supports: isFullSyncSupported,
    // One line per kind, mapping the synced account with its own file.
    read: {
      balance: target => sync(target).then(toAccountBalances),
      operations: (target, query) =>
        sync(target).then(account =>
          toAccountOperations(account, query, host.confirmationsNb?.(account.currency)),
        ),
      balanceHistory: (target, query) =>
        sync(target).then(account => toAccountBalanceHistory(account, query)),
      receive: readReceive,
      accountStatus: readAccountStatus,
      assetStatus: (target, query) => toAssetStatus(target, query, sync),
      staking: target => sync(target).then(toAccountStaking),
    },
    sync,
  };
}
