import type { AccountDataSource } from "@domain/api-account-data";
import type { AccountSendCapability } from "@domain/api-account-transaction";
import type { AccountUUID } from "@domain/entity-account";
import { AccountDataSourceIdSchema } from "@domain/entity-account-data";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import type { AccountModuleHost } from "./accountModuleHost";
import { createAccountModuleReaders } from "./internals/accountModuleReaders";
import { createCoinModuleSendCapability } from "./send";

export type CoinModuleSourceOptions = {
  /** A refreshing read of an account module slower than this is aborted; none by default, the caller's signal aside. */
  refreshTimeoutMs?: number;
};

export type CoinModuleAccountDataSource = AccountDataSource & {
  readonly send: AccountSendCapability;
  /** The unspent outputs of a UTXO account, from its stored state. */
  getHoldings(accountUUID: AccountUUID, descriptor: AccountDescriptor): Promise<readonly unknown[]>;
};

/** Serves an account whose currency has a coin module, read through the `AccountModuleApi` the host wraps it in. */
export function createCoinModuleSource(
  host: AccountModuleHost,
  { refreshTimeoutMs }: CoinModuleSourceOptions = {},
): CoinModuleAccountDataSource {
  const readers = createAccountModuleReaders(host, { refreshTimeoutMs });
  return {
    id: AccountDataSourceIdSchema.parse("coin-module"),
    supports: readers.supports,
    read: readers.read,
    send: createCoinModuleSendCapability(host, readers.sendDependencies),
    getHoldings: readers.getHoldings,
  };
}
