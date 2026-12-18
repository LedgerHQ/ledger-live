import {
  abortReason,
  AccountDataNotServedError,
  type AccountDataReader,
  type AccountTarget,
} from "@domain/api-account-data";
import type { AccountUUID } from "@domain/entity-account";
import type { AccountDataKind } from "@domain/entity-account-data";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import type { AccountOperationsPage } from "@domain/entity-account-operation";
import type { AccountExistence } from "@domain/entity-account-existence";
import type { AccountGateResult } from "@domain/entity-account-gate";
import { currencyIdFromNetwork } from "@domain/entity-network";
import { createAccountLock, type AccountLock } from "@features/platform-coin-modules";
import type { AccountOperation } from "@ledgerhq/account-module-framework";
import type { Page } from "@ledgerhq/coin-module-framework/api/types";
import type { AccountModuleBinding, AccountModuleHost } from "../accountModuleHost";
import { withoutPendingOperations, withPendingOperations } from "./pendingFirst";
import { createRefreshing, type Refreshing } from "./refresh";
import { toAccountBalances } from "./toAccountBalances";
import { toAccountOperationsPage } from "./toAccountModuleOperations";
import { toAccountReceive } from "./toAccountReceive";
import { toAccountStaking } from "./toAccountStaking";

const DEFAULT_OPERATIONS_LIMIT = 50;
/** The most history pages one read walks when `filterAsset` empties them. */
const MAX_OPERATIONS_PAGES_PER_READ = 5;

const SERVED_KINDS: ReadonlySet<AccountDataKind> = new Set<AccountDataKind>([
  "balance",
  "operations",
  "receive",
  "staking",
  "accountExistence",
  "accountGate",
]);

export type AccountModuleReaders = {
  /** Synchronous: whether the account's currency is read through its account module. */
  routes(descriptor: AccountDescriptor): boolean;
  supports(descriptor: AccountDescriptor, kind: AccountDataKind): boolean;
  read: {
    balance: AccountDataReader<"balance">;
    operations: AccountDataReader<"operations">;
    receive: AccountDataReader<"receive">;
    staking: AccountDataReader<"staking">;
    accountExistence: AccountDataReader<"accountExistence">;
    accountGate: AccountDataReader<"accountGate">;
  };
  getHoldings(accountUUID: AccountUUID, descriptor: AccountDescriptor): Promise<readonly unknown[]>;
  /** What the send capability shares with the readers: the same routing, account lock and refresh timeout. */
  sendDependencies: {
    routes: AccountModuleReaders["routes"];
    lock: AccountLock;
    refreshing: Refreshing;
  };
};

/** The account module wraps a failing balance read of the coin module: the coin module's own error is answered, as a direct read would. */
function unwrapBalanceError(error: unknown): never {
  if (error instanceof Error && error.name === "UnexpectedGetBalanceError" && error.cause) {
    throw error.cause;
  }
  throw error;
}

/** The reads of the accounts whose currency the host serves through an `AccountModuleApi`. */
export function createAccountModuleReaders(
  host: AccountModuleHost,
  { refreshTimeoutMs }: { refreshTimeoutMs?: number } = {},
): AccountModuleReaders {
  const lock = host.lock ?? createAccountLock();
  const refreshing = createRefreshing(refreshTimeoutMs);
  const blacklisted = () => new Set(host.blacklistedTokenIds?.());

  const routes = (descriptor: AccountDescriptor): boolean => {
    try {
      return host.isCurrencySupported(currencyIdFromNetwork(descriptor.network));
    } catch {
      return false;
    }
  };

  const supports = (descriptor: AccountDescriptor, kind: AccountDataKind): boolean => {
    if (!SERVED_KINDS.has(kind)) return false;
    try {
      const currencyId = currencyIdFromNetwork(descriptor.network);
      if (!host.isCurrencySupported(currencyId)) return false;
      if (descriptor.type === "utxo" && host.supportsUtxo?.(currencyId) !== true) return false;
      if (kind === "operations") return host.servesOperations?.(descriptor) === true;
      if (kind === "receive") return host.servesReceive?.(descriptor) === true;
      return true;
    } catch {
      return false;
    }
  };

  const bindingOf = async (descriptor: AccountDescriptor, signal?: AbortSignal) => {
    if (signal?.aborted) throw abortReason(signal);
    const currencyId = currencyIdFromNetwork(descriptor.network);
    const binding = await host.getAccountModule(currencyId);
    if (signal?.aborted) throw abortReason(signal);
    if (!binding) {
      throw new AccountDataNotServedError(`No account module for ${currencyId}`);
    }
    return { currencyId, binding };
  };

  const accountOf = async (
    accountUUID: AccountUUID,
    descriptor: AccountDescriptor,
    signal?: AbortSignal,
  ) => {
    const { currencyId, binding } = await bindingOf(descriptor, signal);
    const account = await binding.accountDataOf(accountUUID, descriptor);
    return { currencyId, binding, account };
  };

  const readerOf = async (
    accountUUID: AccountUUID,
    descriptor: AccountDescriptor,
    binding: AccountModuleBinding,
  ) => {
    if (binding.readAlone) {
      const { module, account } = await binding.readAlone(accountUUID, descriptor);
      return { module, account, run: <T>(task: () => Promise<T>) => task() };
    }
    const account = await binding.accountDataOf(accountUUID, descriptor);
    return {
      module: binding.module,
      account,
      run: <T>(task: () => Promise<T>) => lock.run(accountUUID, task),
    };
  };

  const readBalance: AccountDataReader<"balance"> = async ({ accountUUID, descriptor, signal }) => {
    const { currencyId, binding } = await bindingOf(descriptor, signal);
    if (binding.servesBalance === false) {
      throw new AccountDataNotServedError(`No balance read in the ${currencyId} account module`);
    }
    const { module, account, run } = await readerOf(accountUUID, descriptor, binding);
    const { value } = await run(() =>
      refreshing(signal, refreshSignal =>
        module.getBalances(binding.context, account, { refresh: true, signal: refreshSignal }),
      ),
    ).catch(unwrapBalanceError);
    return toAccountBalances(
      currencyId,
      value,
      {
        getTokenId: binding.resolveTokenId,
        partitionsNativeBalance: binding.partitionsNativeBalance,
      },
      blacklisted(),
    );
  };

  const readOperations: AccountDataReader<"operations"> = async (
    { accountUUID, descriptor, cursor, signal },
    query,
  ): Promise<AccountOperationsPage> => {
    const { currencyId, binding, account } = await accountOf(accountUUID, descriptor, signal);
    const limit = query?.limit ?? DEFAULT_OPERATIONS_LIMIT;
    const blacklistedTokenIds = blacklisted();

    const readNextPage = async (from: string) =>
      withoutPendingOperations(
        (await binding.module.listOperations(binding.context, account, { cursor: from, limit }))
          .value,
      );

    const readFirstPage = async (): Promise<Page<AccountOperation>> => {
      const { value } = await lock.run(accountUUID, () =>
        refreshing(signal, refreshSignal =>
          binding.module.readBatch(
            binding.context,
            account,
            { operations: { limit }, pendingOperations: true },
            { refresh: true, signal: refreshSignal },
          ),
        ),
      );
      return withPendingOperations(
        value.operations ?? { items: [] },
        value.pendingOperations ?? [],
      );
    };

    const items: AccountOperation[] = [];
    let page = cursor === undefined ? await readFirstPage() : await readNextPage(cursor);
    let result: AccountOperationsPage = { operations: [] };
    for (let read = 1; ; read++) {
      items.push(...page.items);
      result = await toAccountOperationsPage(
        currencyId,
        { items, ...(page.next ? { next: page.next } : {}) },
        binding.resolveTokenId,
        blacklistedTokenIds,
        query?.filterAsset,
      );
      const pageIsFull = result.operations.length >= (query?.limit ?? 1);
      if (!page.next || pageIsFull || read >= MAX_OPERATIONS_PAGES_PER_READ) break;
      if (signal?.aborted) throw abortReason(signal);
      page = await readNextPage(page.next);
    }
    return result;
  };

  const readReceive: AccountDataReader<"receive"> = async ({ accountUUID, descriptor, signal }) => {
    const fromDescriptor = host.receiveFromDescriptor?.(descriptor);
    if (fromDescriptor) return fromDescriptor;
    const { currencyId, binding, account } = await accountOf(accountUUID, descriptor, signal);
    const { value } = await binding.module.getFreshAddress(binding.context, account);
    const shielded = binding.getShieldedAddress
      ? await binding.getShieldedAddress(binding.context, account)
      : undefined;
    if (signal?.aborted) throw abortReason(signal);
    const receive = toAccountReceive(value, shielded);
    return host.withReceiveMemo ? host.withReceiveMemo(currencyId, receive) : receive;
  };

  const readStaking: AccountDataReader<"staking"> = async ({ accountUUID, descriptor, signal }) => {
    const { currencyId, binding } = await bindingOf(descriptor, signal);
    if (!binding.servesStaking) {
      throw new AccountDataNotServedError(`No staking read in the ${currencyId} account module`);
    }
    const { module, account, run } = await readerOf(accountUUID, descriptor, binding);
    const { value } = await run(() =>
      refreshing(signal, refreshSignal =>
        module.getStakes(binding.context, account, { refresh: true, signal: refreshSignal }),
      ),
    );
    return toAccountStaking(currencyId, value);
  };

  const readAccountStatus = async ({ descriptor, signal }: AccountTarget, missing: string) => {
    const { currencyId, binding } = await bindingOf(descriptor, signal);
    if (!binding.getAccountStatus) {
      throw new AccountDataNotServedError(`No ${missing} in ${currencyId} account module`);
    }
    const status = await binding.getAccountStatus(descriptor.key, signal);
    if (signal?.aborted) throw abortReason(signal);
    return { currencyId, ...status };
  };

  const readAccountExistence: AccountDataReader<"accountExistence"> = async (
    target,
  ): Promise<AccountExistence> => {
    const { currencyId, used } = await readAccountStatus(target, "account existence");
    if (used === undefined) {
      throw new AccountDataNotServedError(`No used flag in ${currencyId} account status`);
    }
    return { used };
  };

  const readAccountGate: AccountDataReader<"accountGate"> = async (
    target,
  ): Promise<AccountGateResult> => {
    const { activated } = await readAccountStatus(target, "account gate");
    return { gate: activated === false ? { type: "onboarding" } : null };
  };

  const getHoldings: AccountModuleReaders["getHoldings"] = async (accountUUID, descriptor) => {
    const { currencyId, binding, account } = await accountOf(accountUUID, descriptor);
    const listHoldings = binding.module.getHoldings;
    if (!listHoldings) {
      throw new AccountDataNotServedError(`No UTXO listing for ${currencyId}`);
    }
    const { value } = await listHoldings(binding.context, account);
    return value;
  };

  return {
    routes,
    supports,
    read: {
      balance: readBalance,
      operations: readOperations,
      receive: readReceive,
      staking: readStaking,
      accountExistence: readAccountExistence,
      accountGate: readAccountGate,
    },
    getHoldings,
    sendDependencies: { routes, lock, refreshing },
  };
}
