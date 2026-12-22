import BigNumber from "bignumber.js";
import type { AccountOperation, AccountData, JsonValue } from "@ledgerhq/account-module-framework";
import type { Balance } from "@ledgerhq/coin-module-framework/api/types";
import { encodeAccountId } from "@ledgerhq/ledger-wallet-framework/account/index";
import { mergeOps, type GetAccountShape } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import type { Account, Operation } from "@ledgerhq/types-live";
import type { Utxo } from "@ledgerhq/account-module-holdings";
import type { BitcoinResources } from "@ledgerhq/coin-bitcoin/types";
import { getBridgeApi } from "../bridge";
import { getAccountRawAssignHooks } from "../accountRawAssign";
import { buildSubAccounts } from "../buildSubAccounts";
import { resolveOperationHistoryBound } from "../operationHistoryBound";
import { buildSubOperationIndex } from "@ledgerhq/ledger-wallet-framework/serialization";
import {
  buildParentOperations,
  isInternalLiveOp,
  TOKEN_OPT_TYPES,
  withoutRereadTransactions,
} from "../getAccountShape";
import { boundByTransaction } from "../boundByTransaction";
import { moduleOperationIdOf } from "./legacyHistory";
import { withDistinctOperationIds } from "../utils";
import {
  descriptorOfAccount,
  descriptorOf,
  exportModuleState,
  throwFirstFailure,
  getAccountData,
  getAccountModule,
  storedModuleDataOf,
  syncedHeightOf,
  accountModuleContext,
  isUtxoAccount,
  underAccountLock,
} from "./host";
import { accountUUIDOf } from "./shared";
import { isInBlock, toLiveOperation } from "./operations";
import { bitcoinResourcesOf } from "./utxoResources";
import type { OperationCommon } from "../types";

const PAGE_SIZE = 100;

async function readStoredHistory(
  module: Awaited<ReturnType<typeof getAccountModule>>,
  context: ReturnType<typeof accountModuleContext>,
  account: AccountData<JsonValue>,
  firstPage: { items: AccountOperation[]; next?: string },
  maxOperations: number | undefined,
): Promise<AccountOperation[]> {
  const operations = firstPage.items.filter(isInBlock);
  let cursor = firstPage.next;
  // Past the bound, read on while the next page may hold more rows of the boundary transaction.
  const needsMore = () =>
    maxOperations === undefined ||
    operations.length < maxOperations ||
    (maxOperations > 0 &&
      operations[operations.length - 1].hash === operations[maxOperations - 1].hash);
  while (cursor && needsMore()) {
    const { value: page } = await module.listOperations(context, account as never, {
      cursor,
      limit: PAGE_SIZE,
    });
    operations.push(...page.items.filter(isInBlock));
    cursor = page.next;
  }
  return boundByTransaction(operations, maxOperations);
}

const isNative = (balance: Balance) => balance.asset.type === "native";

function partition<T>(items: T[], test: (item: T) => boolean): [T[], T[]] {
  const passed: T[] = [];
  const failed: T[] = [];
  for (const item of items) (test(item) ? passed : failed).push(item);
  return [passed, failed];
}

type AccountShapeInfo = Parameters<GetAccountShape>[0];

/**
 * Reads the extended public key of an account the scan discovers, which has no `xpub` yet. Given the
 * account-level path, `purpose'/coin'/index'`.
 */
export type ResolveAccountXpub = (
  info: AccountShapeInfo,
  accountPath: string,
) => Promise<string | undefined>;

/** The account-level path of the scanned account: the scheme's `purpose'/coin'`, then its index. */
export function scannedAccountPath(derivationPath: string, index: number): string {
  return `${derivationPath.split("/", 2).join("/")}/${index}'`;
}

export function accountModuleGetAccountShape(
  network: string,
  kind: string,
  resolveXpub?: ResolveAccountXpub,
): GetAccountShape {
  return async (info, syncConfig) => {
    const { address, initialAccount, currency, derivationMode, derivationPath, index } = info;
    const bridgeApi = await getBridgeApi(currency, network);
    const accountPath = scannedAccountPath(derivationPath, index);
    const xpub =
      initialAccount?.xpub ?? (initialAccount ? undefined : await resolveXpub?.(info, accountPath));
    const isUtxo = isUtxoAccount(currency, xpub);
    const module = await getAccountModule(currency, kind, bridgeApi, isUtxo);
    bridgeApi.getChainSpecificRules?.getAccountShape(address);
    const context = accountModuleContext(currency.id, isUtxo);
    const descriptor =
      isUtxo && initialAccount
        ? descriptorOfAccount(initialAccount)
        : isUtxo && xpub
          ? descriptorOf({
              currencyId: currency.id,
              index,
              key: xpub,
              derivationPath: accountPath,
            })
          : descriptorOf({
              currencyId: currency.id,
              index,
              key: address,
              derivationPath,
            });
    const historyWasCleared = !initialAccount?.syncHash;
    const accountId = encodeAccountId({
      type: "js",
      version: "2",
      currencyId: currency.id,
      derivationMode,
      xpubOrAddress: descriptor.key,
    });
    const accountUUID = accountUUIDOf(
      initialAccount ?? {
        id: accountId,
        derivationMode,
        index,
        xpub: isUtxo ? descriptor.key : xpub,
        currency,
        freshAddress: address,
      },
    );
    const { maxOperations } = resolveOperationHistoryBound(currency.id, currency.family);
    const accountData = await getAccountData(
      descriptor,
      historyWasCleared || !initialAccount
        ? undefined
        : storedModuleDataOf(initialAccount, descriptor.key),
    );

    const { batch, stored, removedIds, full, fresh, record } = await underAccountLock(
      accountUUID,
      async () => {
        const full = historyWasCleared || (await accountData.state.get()) === undefined;
        const read = await module.readBatch(
          context,
          accountData as never,
          {
            balances: true,
            operations: { limit: PAGE_SIZE },
            pendingOperations: true,
            stakes: !isUtxo,
            utxos: isUtxo,
          },
          { refresh: true, full },
        );
        throwFirstFailure(read);
        const batch = read.value;

        // Read in full, the module writes every operation again; otherwise it writes what changed,
        // and the stored rows hold the rest.
        const { upserted, removed } = accountData.changes();
        const stored = full
          ? await readStoredHistory(
              module,
              context,
              accountData,
              batch.operations ?? { items: [] },
              maxOperations,
            )
          : upserted.filter(isInBlock);
        const removedIds = full
          ? []
          : [...removed, ...upserted.filter(op => !isInBlock(op)).map(op => op.id)];
        const fresh = isUtxo
          ? (await module.getFreshAddress(context, accountData as never)).value
          : undefined;
        return {
          batch,
          stored,
          removedIds,
          full,
          fresh,
          record: await exportModuleState(accountData),
        };
      },
    );
    const { fromOperationExtraRaw } = await getAccountRawAssignHooks(network);
    const liveOperations = stored.map(
      op =>
        toLiveOperation(accountId, op, fromOperationExtraRaw, descriptor.key) as OperationCommon,
    );
    // As on the bitcoin family: a transaction the network holds in its mempool is an operation with
    // no block, and only what this app sent and the network has not seen yet is pending.
    const [mempool, sent] = partition(
      batch.pendingOperations ?? [],
      op => isUtxo && op.optimistic !== true,
    );
    const pendingOperations: Operation[] = sent.map(op =>
      toLiveOperation(accountId, op, fromOperationExtraRaw, descriptor.key),
    );
    liveOperations.push(
      ...mempool.map(
        op =>
          toLiveOperation(accountId, op, fromOperationExtraRaw, descriptor.key) as OperationCommon,
      ),
    );

    const balances = batch.balances ?? [];
    const native = balances.find(isNative);
    const nativeBalance = native?.value ?? 0n;
    const nativeLocked = native?.locked ?? 0n;

    const assetOperations = liveOperations.filter(
      op => op.extra?.assetReference && op.extra?.assetOwner && !TOKEN_OPT_TYPES.has(op.type),
    );
    const subAccounts = await buildSubAccounts({
      accountId,
      allTokenAssetsBalances: balances.filter(balance => !isNative(balance)),
      syncConfig,
      operations: assetOperations,
      getTokenFromAsset: bridgeApi.getTokenFromAsset,
      exactAssetMatch: bridgeApi.exactAssetMatch,
    });
    const internalOperations = liveOperations.filter(isInternalLiveOp);
    const newOperations = buildParentOperations(
      buildSubOperationIndex(subAccounts.map(sub => ({ ...sub, pendingOperations: [] }))),
      liveOperations.filter(op => !isInternalLiveOp(op)),
      withDistinctOperationIds(internalOperations),
      accountId,
      address,
      bridgeApi.tokenOptParentRow === true,
      undefined,
      true,
    ) as Operation[];
    const removed = new Set(removedIds);
    const kept = (initialAccount?.operations ?? []).filter(row => {
      const id = moduleOperationIdOf(row, descriptor.key);
      return id === undefined || !removed.has(id);
    });
    const operations = full
      ? newOperations
      : boundByTransaction(
          mergeOps(withoutRereadTransactions(kept, newOperations, true), newOperations),
          maxOperations,
        );

    const shape: Partial<Account> & { bitcoinResources?: BitcoinResources } = {
      id: accountId,
      xpub: descriptor.key,
      ...(fresh ? { freshAddress: fresh.address, freshAddressPath: fresh.derivationPath } : {}),
      blockHeight:
        syncedHeightOf(record) ?? operations[0]?.blockHeight ?? initialAccount?.blockHeight ?? 0,
      balance: new BigNumber(nativeBalance.toString()),
      spendableBalance: new BigNumber((nativeBalance - nativeLocked).toString()),
      operations,
      operationsCount: operations.length,
      pendingOperations,
      subAccounts,
      syncHash: "account-module",
      accountModule: record,
      ...(isUtxo ? { bitcoinResources: bitcoinResourcesOf((batch.utxos ?? []) as Utxo[]) } : {}),
    };
    return shape;
  };
}
