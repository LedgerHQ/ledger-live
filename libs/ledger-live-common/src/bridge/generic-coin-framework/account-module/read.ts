import {
  compareNewestFirst,
  type AccountDescriptor,
  type AccountModuleApi,
  type AccountOperation,
  type DerivedAddress,
} from "@ledgerhq/account-module-framework";
import type { Balance } from "@ledgerhq/coin-module-framework/api/types";
import { UnexpectedGetBalanceError } from "@ledgerhq/coin-module-framework/errors";
import type { AccountUUID } from "@domain/entity-account";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { AccountModuleRecord } from "@ledgerhq/types-live";
import { CurrencyRegionRestrictedError } from "../../../errors";
import { buildContext } from "../api/context";
import { boundByTransaction } from "../boundByTransaction";
import { isRegionRestrictedFailure } from "../regionRestriction";
import {
  createAccountData,
  exportModuleState,
  getAccountModule,
  getUtxoAccountModule,
  type ModuleAccountData,
  type ModuleBridgeOptions,
  type StoredModuleData,
} from "./host";
import { underAccountLock } from "./lock";
import { isInBlock } from "./operations";

export type AccountModuleSnapshot = {
  balances: Balance[];
  operations: AccountOperation[];
  removedIds: string[];
  /** The whole history was read: it replaces the stored rows. */
  full: boolean;
  record: AccountModuleRecord;
};

// By name: the account module can bundle its own coin-module-framework, which defeats instanceof.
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

type ReadInput = {
  accountUUID: AccountUUID | undefined;
  currency: CryptoCurrency;
  descriptor: AccountDescriptor;
  stored: StoredModuleData | undefined;
  maxOperations: number | undefined;
};

async function readModule(
  module: Pick<AccountModuleApi<any>, "readBatch">,
  data: ModuleAccountData,
  { currency, stored, maxOperations }: ReadInput,
): Promise<AccountModuleSnapshot> {
  const full = stored?.state === undefined;
  const read = await module.readBatch(
    buildContext(currency.id),
    data as never,
    { balances: true, operations: { limit: 1 } },
    { refresh: true, full },
  );
  const failure = Object.values(read.failures ?? {}).find(Boolean);
  if (failure) throw await asSyncError(failure.error, currency);
  const { upserted, removed } = data.changes();
  const confirmed = upserted.filter(isInBlock).sort(compareNewestFirst);
  const noLongerInBlock = upserted.filter(op => !isInBlock(op)).map(op => op.id);
  return {
    balances: read.value.balances ?? [],
    operations: boundByTransaction(confirmed, maxOperations),
    removedIds: [...removed, ...noLongerInBlock],
    full,
    record: await exportModuleState(data),
  };
}

export async function readAccountModule({
  kind,
  bridgeApi,
  ...input
}: ReadInput & { kind: string; bridgeApi: ModuleBridgeOptions }): Promise<AccountModuleSnapshot> {
  const module = await getAccountModule(input.currency, kind, bridgeApi);
  const data = createAccountData(input.descriptor, input.stored);
  return underAccountLock(input.accountUUID, () => readModule(module, data, input));
}

export async function readUtxoAccountModule(
  input: ReadInput,
): Promise<AccountModuleSnapshot & { freshAddress: DerivedAddress }> {
  const module = await getUtxoAccountModule(input.currency);
  const data = createAccountData(input.descriptor, input.stored);
  return underAccountLock(input.accountUUID, async () => {
    const snapshot = await readModule(module, data, input);
    const { value: freshAddress } = await module.getFreshAddress(
      buildContext(input.currency.id),
      data as never,
    );
    return { ...snapshot, freshAddress };
  });
}
