import {
  abortReason,
  AccountDataNotServedError,
  type AccountDataReader,
  type AccountDataSource,
} from "@domain/api-account-data";
import { AccountDataSourceIdSchema, type AccountDataKind } from "@domain/entity-account-data";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import type { AccountStatus } from "@domain/entity-account-status";
import { TronAccountResourcesSchema, type TronAccountResources } from "@domain/entity-account-tron";
import { currencyIdFromNetwork } from "@domain/entity-network";
import type { Stake } from "@ledgerhq/coin-module-framework/api/types";
import type { CoinModuleHost } from "./host";
import { toAccountBalances } from "./internals/toAccountBalances";
import { readOperationsPage } from "./internals/readOperationsPage";
import { toAccountStaking } from "./internals/toAccountStaking";

const MAX_STAKES_PAGES = 20;

const toNonNegativeIntStr = (value: unknown): string => {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return Math.trunc(value).toString();
  }
  if (typeof value === "bigint" && value > 0n) return value.toString();
  if (typeof value === "string" && /^\d+$/.test(value)) return value;
  return "0";
};

/** Serves an account whose currency has a coin module, reading the coin module itself, with no bridge in between. */
export function createCoinModuleSource(host: CoinModuleHost): AccountDataSource {
  /** An account-based coin module reads the address, a utxo one the xpub. */
  const subjectOf = async ({ type, network, key }: AccountDescriptor) =>
    type === "utxo" || !host.addressOf ? key : host.addressOf(currencyIdFromNetwork(network), key);

  const supports = ({ type, network }: AccountDescriptor, kind: AccountDataKind) => {
    try {
      const currencyId = currencyIdFromNetwork(network);
      return (
        host.isCurrencySupported(currencyId) &&
        (type !== "utxo" || host.readsXpub?.(currencyId) === true) &&
        (kind !== "operations" || host.paginatesOperations?.(currencyId) === true) &&
        (kind !== "tronResources" || currencyId === "tron")
      );
    } catch {
      return false;
    }
  };

  const readBalance: AccountDataReader<"balance"> = async ({ descriptor }) => {
    const currencyId = currencyIdFromNetwork(descriptor.network);
    const api = await host.getApi(currencyId);
    if (!api) {
      throw new AccountDataNotServedError(`No balance read in the ${currencyId} coin module`);
    }
    return toAccountBalances(
      currencyId,
      await api.getBalance(await subjectOf(descriptor)),
      api,
      new Set(host.blacklistedTokenIds?.()),
    );
  };

  const readOperations: AccountDataReader<"operations"> = async ({ descriptor, cursor }, query) => {
    const currencyId = currencyIdFromNetwork(descriptor.network);
    const api = await host.getOperationsApi?.(currencyId);
    if (!api) {
      throw new AccountDataNotServedError(`No operations read in the ${currencyId} coin module`);
    }
    return readOperationsPage(api, {
      currencyId,
      subject: await subjectOf(descriptor),
      cursor,
      limit: query?.limit,
      filterAsset: query?.filterAsset,
      blacklistedTokenIds: new Set(host.blacklistedTokenIds?.()),
    });
  };

  const readAccountStatus: AccountDataReader<"accountStatus"> = async ({
    descriptor,
    signal,
  }): Promise<AccountStatus> => {
    const currencyId = currencyIdFromNetwork(descriptor.network);
    const api = await host.getAccountStatusApi?.(currencyId);
    if (signal?.aborted) throw abortReason(signal);
    if (!api) {
      throw new AccountDataNotServedError(`No account status in the ${currencyId} coin module`);
    }
    const { activated, used } = await api.getAccountStatus(descriptor.key, signal);
    if (signal?.aborted) throw abortReason(signal);
    if (used === undefined) {
      throw new AccountDataNotServedError(`No used flag in the ${currencyId} account status`);
    }
    return { used, gate: activated === false ? { type: "onboarding" } : null };
  };

  const readStaking: AccountDataReader<"staking"> = async ({ descriptor, signal }) => {
    const currencyId = currencyIdFromNetwork(descriptor.network);
    const api = await host.getStakingApi?.(currencyId);
    if (signal?.aborted) throw abortReason(signal);
    if (!api) {
      throw new AccountDataNotServedError(`No staking read in the ${currencyId} coin module`);
    }
    const subject = await subjectOf(descriptor);
    const stakes: Stake[] = [];
    let cursor: string | undefined;
    let exhausted = false;
    for (let pageIndex = 0; pageIndex < MAX_STAKES_PAGES; pageIndex += 1) {
      if (signal?.aborted) throw abortReason(signal);
      const page = await api.getStakes(subject, cursor ? { cursor } : undefined);
      stakes.push(...page.items);
      if (!page.next) {
        exhausted = true;
        break;
      }
      if (page.next === cursor) {
        throw new AccountDataNotServedError(
          `Staking pagination cursor did not advance for ${currencyId}`,
        );
      }
      cursor = page.next;
    }
    if (!exhausted) {
      throw new AccountDataNotServedError(
        `Staking pagination exceeded ${MAX_STAKES_PAGES} pages for ${currencyId}`,
      );
    }
    return toAccountStaking(currencyId, stakes);
  };

  const readTronResources: AccountDataReader<"tronResources"> = async ({
    descriptor,
    signal,
  }): Promise<TronAccountResources> => {
    const currencyId = currencyIdFromNetwork(descriptor.network);
    const api = await host.getAccountInfoApi?.(currencyId);
    if (signal?.aborted) throw abortReason(signal);
    if (!api) {
      throw new AccountDataNotServedError(`No accountInfo in the ${currencyId} coin module`);
    }
    const subject = await subjectOf(descriptor);
    const info = await api.getAccountInfo(subject);
    if (signal?.aborted) throw abortReason(signal);
    if (info.type !== "tron" || info.frozenBalance === undefined) {
      throw new AccountDataNotServedError(`Incomplete tron accountInfo for ${currencyId}`);
    }
    return TronAccountResourcesSchema.parse({
      energy: toNonNegativeIntStr(info.energy),
      ...(info.energyLimit !== undefined
        ? { energyLimit: toNonNegativeIntStr(info.energyLimit) }
        : {}),
      bandwidth: toNonNegativeIntStr(info.bandwidth),
      frozenBalance: toNonNegativeIntStr(info.frozenBalance),
    });
  };

  return {
    id: AccountDataSourceIdSchema.parse("coin-module"),
    supports,
    read: {
      balance: readBalance,
      operations: readOperations,
      accountStatus: readAccountStatus,
      staking: readStaking,
      tronResources: readTronResources,
    },
  };
}
