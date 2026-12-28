import {
  abortReason,
  AccountDataNotServedError,
  type AccountDataReader,
  type AccountDataSource,
  type AccountTarget,
} from "@domain/api-account-data";
import { AccountDataSourceIdSchema, type AccountDataKind } from "@domain/entity-account-data";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import type { AccountExistence } from "@domain/entity-account-existence";
import type { AccountGateResult } from "@domain/entity-account-gate";
import { currencyIdFromNetwork } from "@domain/entity-network";
import type { Stake } from "@ledgerhq/coin-module-framework/api/types";
import type { CoinModuleAccountStatus, CoinModuleHost } from "./host";
import { AssetNotOnNetworkError } from "./internals/errors";
import { toAccountBalances } from "./internals/toAccountBalances";
import { readOperationsPage } from "./internals/readOperationsPage";
import { toAccountStaking } from "./internals/toAccountStaking";

const MAX_STAKES_PAGES = 20;

/** Serves an account whose currency has a coin module, reading the coin module itself, with no bridge in between. */
export function createCoinModuleSource(host: CoinModuleHost): AccountDataSource {
  /** An account-based coin module reads the address, a utxo one the xpub. */
  const subjectOf = async ({ type, network, key }: AccountDescriptor) =>
    type === "utxo" || !host.addressOf ? key : host.addressOf(currencyIdFromNetwork(network), key);

  const supports = (descriptor: AccountDescriptor, kind: AccountDataKind) => {
    try {
      const currencyId = currencyIdFromNetwork(descriptor.network);
      if (kind === "assetGate") return host.receiveGates?.(currencyId) !== undefined;
      if (kind === "accountGate" && host.receiveGates?.(currencyId)?.hasAccountGate === false) {
        return true;
      }
      return (
        host.isCurrencySupported(currencyId) &&
        (descriptor.type !== "utxo" || host.readsXpub?.(currencyId) === true) &&
        (kind !== "operations" || host.paginatesOperations?.(currencyId) === true) &&
        (kind !== "receive" || host.isReceiveFromDescriptor?.(descriptor) === true)
      );
    } catch {
      return false;
    }
  };

  const readReceive: AccountDataReader<"receive"> = async ({ descriptor }) => {
    if (!host.receiveFromDescriptor || !supports(descriptor, "receive")) {
      throw new AccountDataNotServedError(
        `No receive from the ${descriptor.network} account descriptor`,
      );
    }
    return host.receiveFromDescriptor(descriptor);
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

  const readAccountStatus = async (
    { descriptor, signal }: AccountTarget,
    missing: string,
  ): Promise<CoinModuleAccountStatus> => {
    const currencyId = currencyIdFromNetwork(descriptor.network);
    const api = await host.getAccountStatusApi?.(currencyId);
    if (signal?.aborted) throw abortReason(signal);
    if (!api) {
      throw new AccountDataNotServedError(`No ${missing} in the ${currencyId} coin module`);
    }
    const status = await api.getAccountStatus(descriptor.key, signal);
    if (signal?.aborted) throw abortReason(signal);
    return status;
  };

  const readAccountExistence: AccountDataReader<"accountExistence"> = async (
    target,
  ): Promise<AccountExistence> => {
    const { used } = await readAccountStatus(target, "account existence");
    if (used === undefined) {
      throw new AccountDataNotServedError(
        `No used flag in the ${currencyIdFromNetwork(target.descriptor.network)} account status`,
      );
    }
    return { used };
  };

  const readAccountGate: AccountDataReader<"accountGate"> = async (
    target,
  ): Promise<AccountGateResult> => {
    if (
      host.receiveGates?.(currencyIdFromNetwork(target.descriptor.network))?.hasAccountGate ===
      false
    ) {
      return { gate: null };
    }
    const { activated } = await readAccountStatus(target, "account gate");
    return { gate: activated === false ? { type: "onboarding" } : null };
  };

  const readAssetGate: AccountDataReader<"assetGate"> = async ({ descriptor }, query) => {
    const currencyId = currencyIdFromNetwork(descriptor.network);
    if (!query) throw new AssetNotOnNetworkError("A receiving asset is required");
    const { assetId } = query;
    if (assetId !== currencyId) {
      if (!host.tokenParentId || host.receiveGates?.(currencyId)?.hasAssetGate !== false) {
        throw new AccountDataNotServedError("A token asset gate reader is required");
      }
      if ((await host.tokenParentId(assetId)) !== currencyId) {
        throw new AssetNotOnNetworkError(
          "The selected asset does not belong to the receiving network",
        );
      }
    }
    return { assetId, gate: null };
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
      accountExistence: readAccountExistence,
      accountGate: readAccountGate,
      assetGate: readAssetGate,
      staking: readStaking,
      receive: readReceive,
    },
  };
}
