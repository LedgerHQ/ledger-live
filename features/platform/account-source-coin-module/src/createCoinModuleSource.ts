import {
  abortReason,
  AccountDataNotServedError,
  type AccountDataReader,
  type AccountDataSource,
  type AccountTarget,
} from "@domain/api-account-data";
import { AccountDataSourceIdSchema, type AccountDataKind } from "@domain/entity-account-data";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import type { AccountGate, AccountStatus } from "@domain/entity-account-status";
import { currencyIdFromNetwork } from "@domain/entity-network";
import type { Stake } from "@ledgerhq/coin-module-framework/api/types";
import type { CoinModuleHost } from "./host";
import { toAccountBalances } from "./internals/toAccountBalances";
import { readOperationsPage } from "./internals/readOperationsPage";
import { toAccountStaking } from "./internals/toAccountStaking";

const MAX_STAKES_PAGES = 20;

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
        (kind !== "operations" || host.paginatesOperations?.(currencyId) === true)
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

  const getAccountStatus = async ({ descriptor, signal }: AccountTarget) => {
    const currencyId = currencyIdFromNetwork(descriptor.network);
    const api = await host.getAccountStatusApi?.(currencyId);
    if (signal?.aborted) throw abortReason(signal);
    if (!api) {
      throw new AccountDataNotServedError(`No account status in the ${currencyId} coin module`);
    }
    const status = await api.getAccountStatus(descriptor.key, signal);
    if (signal?.aborted) throw abortReason(signal);
    return { currencyId, ...status };
  };

  const gateOf = (activated: boolean | undefined): AccountGate | null =>
    activated === false ? { type: "onboarding" } : null;

  const readAccountStatus: AccountDataReader<"accountStatus"> = async (
    target,
  ): Promise<AccountStatus> => {
    const { currencyId, activated, used } = await getAccountStatus(target);
    if (used === undefined) {
      throw new AccountDataNotServedError(`No used flag in the ${currencyId} account status`);
    }
    return { used, gate: gateOf(activated) };
  };

  const readAccountGate: AccountDataReader<"accountGate"> = async target => {
    const { currencyId, activated } = await getAccountStatus(target);
    if (activated === undefined) {
      throw new AccountDataNotServedError(`No activated flag in the ${currencyId} account status`);
    }
    return { gate: gateOf(activated) };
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

  return {
    id: AccountDataSourceIdSchema.parse("coin-module"),
    supports,
    read: {
      balance: readBalance,
      operations: readOperations,
      accountStatus: readAccountStatus,
      accountGate: readAccountGate,
      staking: readStaking,
    },
  };
}
