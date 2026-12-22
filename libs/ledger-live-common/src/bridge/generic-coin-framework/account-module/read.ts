import {
  compareNewestFirst,
  type AccountDescriptor,
  type AccountOperation,
} from "@ledgerhq/account-module-framework";
import type { Balance } from "@ledgerhq/coin-module-framework/api/types";
import { UnexpectedGetBalanceError } from "@ledgerhq/coin-module-framework/errors";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { AccountModuleRecord } from "@ledgerhq/types-live";
import { CurrencyRegionRestrictedError } from "../../../errors";
import { buildContext } from "../api/context";
import { boundByTransaction } from "../boundByTransaction";
import { isRegionRestrictedFailure } from "../regionRestriction";
import {
  exportModuleState,
  getAccountData,
  getAccountModule,
  underAccountLock,
  type StoredModuleData,
} from "./host";
import { isInBlock } from "./operations";

export type AccountModuleSnapshot = {
  balances: Balance[];
  /** The operations the module wrote in a block, newest first. */
  operations: AccountOperation[];
  /** The ids of the stored operations the module dropped. */
  removedIds: string[];
  /** A read of the whole history: no module state was stored, the stored rows are not the module's. */
  full: boolean;
  record: AccountModuleRecord;
};

// The account module bundles its own coin-module-framework, so its error classes fail instanceof.
function isGetBalanceError(error: Error): boolean {
  return error.name === UnexpectedGetBalanceError.name;
}

async function asSyncError(error: Error, currency: CryptoCurrency): Promise<Error> {
  if (!isGetBalanceError(error)) return error;
  const cause = error.cause ?? error;
  const config = await buildContext(currency.id)
    .config()
    .catch(() => undefined);
  if (isRegionRestrictedFailure(cause, config)) {
    return new CurrencyRegionRestrictedError(currency.name, cause);
  }
  return new UnexpectedGetBalanceError("", cause);
}

export async function readAccountModule({
  currency,
  kind,
  bridgeApi,
  descriptor,
  stored,
  maxOperations,
  accountUUID,
}: {
  currency: CryptoCurrency;
  kind: string;
  bridgeApi: Pick<BridgeApi, "stakingSupported" | "balanceOptions">;
  descriptor: AccountDescriptor;
  stored: StoredModuleData | undefined;
  maxOperations: number | undefined;
  accountUUID?: string;
}): Promise<AccountModuleSnapshot> {
  const module = await getAccountModule(currency, kind, bridgeApi, false);
  const context = buildContext(currency.id);
  const data = await getAccountData(descriptor, stored);
  return underAccountLock(accountUUID, async () => {
    const full = (await data.state.get()) === undefined;
    const read = await module.readBatch(
      context,
      data,
      { balances: true, operations: { limit: 1 } },
      { refresh: true, full },
    );
    const failure = Object.values(read.failures ?? {}).find(Boolean);
    if (failure) throw await asSyncError(failure.error, currency);
    const { upserted, removed } = data.changes();
    const written = upserted.filter(isInBlock).sort(compareNewestFirst);
    // A written operation that is no longer in a block (a reorg) leaves its stored row too.
    const unblocked = upserted.filter(op => !isInBlock(op)).map(op => op.id);
    return {
      balances: read.value.balances ?? [],
      operations: boundByTransaction(written, maxOperations),
      removedIds: [...removed, ...unblocked],
      full,
      record: await exportModuleState(data),
    };
  });
}
