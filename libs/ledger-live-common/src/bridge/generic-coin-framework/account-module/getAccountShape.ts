import BigNumber from "bignumber.js";
import type { AccountOperation, AccountData, JsonValue } from "@ledgerhq/account-module-framework";
import type { Balance } from "@ledgerhq/coin-module-framework/api/types";
import { encodeAccountId } from "@ledgerhq/ledger-wallet-framework/account/index";
import type { GetAccountShape } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import type { Account, Operation } from "@ledgerhq/types-live";
import type { Utxo } from "@ledgerhq/account-module-holdings";
import type { BitcoinResources } from "@ledgerhq/coin-bitcoin/types";
import { getBridgeApi } from "../bridge";
import { getAccountRawAssignHooks } from "../accountRawAssign";
import { buildSubAccounts } from "../buildSubAccounts";
import { resolveOperationHistoryBound } from "../operationHistoryBound";
import { buildSubOperationIndex } from "@ledgerhq/ledger-wallet-framework/serialization";
import { buildParentOperations, isInternalLiveOp, TOKEN_OPT_TYPES } from "../getAccountShape";
import { withDistinctOperationIds } from "../utils";
import {
  descriptorOfAccount,
  descriptorOf,
  exportAccountData,
  throwFirstFailure,
  getAccountData,
  getAccountModule,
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
  while (cursor && (maxOperations === undefined || operations.length < maxOperations)) {
    const { value: page } = await module.listOperations(context, account as never, {
      cursor,
      limit: PAGE_SIZE,
    });
    operations.push(...page.items.filter(isInBlock));
    cursor = page.next;
  }
  return maxOperations === undefined ? operations : operations.slice(0, maxOperations);
}

const isNative = (balance: Balance) => balance.asset.type === "native";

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
    const accountData = await getAccountData(
      descriptor,
      historyWasCleared ? undefined : initialAccount?.accountModule,
      accountUUID,
    );

    const { batch, stored, fresh, record } = await underAccountLock(accountUUID, async () => {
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
        { refresh: true, full: historyWasCleared },
      );
      throwFirstFailure(read);
      const batch = read.value;

      const { maxOperations } = resolveOperationHistoryBound(currency.id, currency.family);
      const stored = await readStoredHistory(
        module,
        context,
        accountData,
        batch.operations ?? { items: [] },
        maxOperations,
      );
      const fresh = isUtxo
        ? (await module.getFreshAddress(context, accountData as never)).value
        : undefined;
      return { batch, stored, fresh, record: await exportAccountData(accountData) };
    });
    const { fromOperationExtraRaw } = await getAccountRawAssignHooks(network);
    const liveOperations = stored.map(
      op => toLiveOperation(accountId, op, fromOperationExtraRaw) as OperationCommon,
    );
    const pendingOperations: Operation[] = (batch.pendingOperations ?? []).map(op =>
      toLiveOperation(accountId, op, fromOperationExtraRaw),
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
    const operations = buildParentOperations(
      buildSubOperationIndex(subAccounts.map(sub => ({ ...sub, pendingOperations: [] }))),
      liveOperations.filter(op => !isInternalLiveOp(op)),
      withDistinctOperationIds(internalOperations),
      accountId,
      address,
      bridgeApi.tokenOptParentRow === true,
      undefined,
      true,
    ) as Operation[];

    const shape: Partial<Account> & { bitcoinResources?: BitcoinResources } = {
      id: accountId,
      xpub: descriptor.key,
      ...(fresh ? { freshAddress: fresh.address, freshAddressPath: fresh.derivationPath } : {}),
      blockHeight: operations[0]?.blockHeight ?? initialAccount?.blockHeight ?? 0,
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
