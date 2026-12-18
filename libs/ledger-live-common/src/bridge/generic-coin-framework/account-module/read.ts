import type { AccountDescriptor, AccountOperation } from "@ledgerhq/account-module-framework";
import type { Balance } from "@ledgerhq/coin-module-framework/api/types";
import { UnexpectedGetBalanceError } from "@ledgerhq/coin-module-framework/errors";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { AccountModuleRecord } from "@ledgerhq/types-live";
import { CurrencyRegionRestrictedError } from "../../../errors";
import { buildContext } from "../api/context";
import { isRegionRestrictedFailure } from "../regionRestriction";
import {
  exportAccountData,
  getAccountData,
  getAccountModule,
  listAllOperations,
  underAccountLock,
} from "./host";
import { isInBlock } from "./operations";

export type AccountModuleSnapshot = {
  balances: Balance[];
  operations: AccountOperation[];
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
  record,
  maxOperations,
  accountUUID,
}: {
  currency: CryptoCurrency;
  kind: string;
  bridgeApi: Pick<BridgeApi, "stakingSupported" | "balanceOptions">;
  descriptor: AccountDescriptor;
  record: AccountModuleRecord | undefined;
  maxOperations: number | undefined;
  accountUUID?: string;
}): Promise<AccountModuleSnapshot> {
  const module = await getAccountModule(currency, kind, bridgeApi, false);
  const context = buildContext(currency.id);
  const data = await getAccountData(descriptor, record, accountUUID);
  return underAccountLock(accountUUID, async () => {
    const read = await module.readBatch(
      context,
      data,
      { balances: true, operations: { limit: 1 } },
      { refresh: true, full: record === undefined },
    );
    const failure = Object.values(read.failures ?? {}).find(Boolean);
    if (failure) throw await asSyncError(failure.error, currency);
    const history = (await listAllOperations(data)).filter(isInBlock);
    return {
      balances: read.value.balances ?? [],
      operations: maxOperations === undefined ? history : history.slice(0, maxOperations),
      record: await exportAccountData(data),
    };
  });
}
