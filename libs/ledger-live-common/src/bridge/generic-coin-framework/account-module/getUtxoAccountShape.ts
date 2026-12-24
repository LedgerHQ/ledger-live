import BigNumber from "bignumber.js";
import type { HoldingsAccountState } from "@ledgerhq/account-module-holdings";
import { encodeAccountId } from "@ledgerhq/ledger-wallet-framework/account/index";
import {
  mergeOpsKeepingOlder,
  type GetAccountShape,
} from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import type { AccountModuleRecord, Xpub } from "@ledgerhq/types-live";
import { getAccountRawAssignHooks } from "../accountRawAssign";
import { boundByTransaction } from "../boundByTransaction";
import { resolveOperationHistoryBound } from "../operationHistoryBound";
import type { OperationCommon } from "../types";
import { cleanedOperation } from "../utils";
import { accountPathOf, storedModuleDataOf } from "./host";
import { moduleOperationIdOf } from "./legacyHistory";
import { accountUUIDOf } from "./lock";
import { toLiveOperation } from "./operations";
import { readUtxoAccountModule } from "./read";

function syncedHeightOf(record: AccountModuleRecord): number {
  const state = record.state as { data: HoldingsAccountState } | undefined;
  return state?.data.syncedHeight ?? 0;
}

export function utxoGetAccountShape(network: string, xpub: Xpub): GetAccountShape {
  return async ({ currency, derivationMode, derivationPath, index, initialAccount }) => {
    const accountId = encodeAccountId({
      type: "js",
      version: "2",
      currencyId: currency.id,
      derivationMode,
      xpubOrAddress: xpub,
    });
    const { maxOperations } = resolveOperationHistoryBound(currency.id, network);
    const cacheWasCleared = !initialAccount?.blockHeight;
    const read = await readUtxoAccountModule({
      accountUUID: accountUUIDOf(
        initialAccount ?? {
          id: accountId,
          derivationMode,
          index,
          xpub,
          currency,
          freshAddress: "",
        },
      ),
      currency,
      descriptor: {
        network: currency.id,
        index,
        key: xpub,
        derivationPath: accountPathOf(derivationPath),
      },
      stored: cacheWasCleared ? undefined : storedModuleDataOf(initialAccount, xpub),
      maxOperations,
    });

    const { fromOperationExtraRaw } = await getAccountRawAssignHooks(network);
    const newOperations = read.operations.map(op =>
      cleanedOperation(
        toLiveOperation(accountId, op, xpub, fromOperationExtraRaw) as OperationCommon,
      ),
    );
    const removedIds = new Set(read.removedIds);
    const keptOperations = read.full
      ? []
      : (initialAccount?.operations ?? []).filter(row => {
          const id = moduleOperationIdOf(row, xpub);
          return id === undefined || !removedIds.has(id);
        });
    const operations = boundByTransaction(
      mergeOpsKeepingOlder(keptOperations, newOperations),
      maxOperations,
    );

    const native = read.balances.find(({ asset }) => asset.type === "native");
    const balance = native?.value ?? 0n;
    const locked = native?.locked ?? 0n;
    return {
      id: accountId,
      xpub,
      freshAddress: read.freshAddress.address,
      freshAddressPath: read.freshAddress.derivationPath,
      blockHeight: syncedHeightOf(read.record),
      balance: new BigNumber(balance.toString()),
      spendableBalance: new BigNumber((balance - locked).toString()),
      operations,
      operationsCount: operations.length,
      accountModule: read.record,
    };
  };
}
