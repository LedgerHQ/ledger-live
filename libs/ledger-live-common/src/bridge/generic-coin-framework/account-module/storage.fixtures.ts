import BigNumber from "bignumber.js";
import type { Operation as CoreOperation } from "@ledgerhq/coin-module-framework/api/types";
import { emptyHistoryCache } from "@ledgerhq/ledger-wallet-framework/account/index";
import {
  toAccountRaw,
  type FromFamiliyRaw,
  type ToFamiliyRaw,
} from "@ledgerhq/ledger-wallet-framework/serialization/account";
import type { Account, AccountRaw, Operation } from "@ledgerhq/types-live";

export const ME = "0x1111111111111111111111111111111111111111";
export const OTHER = "0x2222222222222222222222222222222222222222";
export const USDT = "0x3333333333333333333333333333333333333333";
export const XPUB =
  "xpub6CUGRUonZSQ4TWtTMmzXdrXDtypWKiKrhko4egpiMZbpiaQL2jkwSB1icqYh2cfDfVxdx4df189oLKnC5fSwqPfgyP3hooxujYzAu3fDVmz";
export const NATIVE = { type: "native" } as const;

export type Party = { address: string; value: bigint; holdingId?: string };

export const blockAt = (height: number) => ({
  height,
  hash: `b${height}`,
  time: new Date(height * 1000),
});

export type Transfer = {
  hash: string;
  height: number;
  type?: string;
  value?: bigint;
  asset?: unknown;
};

export function transfer({ hash, height, type = "IN", value = 1n, asset = NATIVE }: Transfer) {
  const outgoing = type !== "IN";
  const from = outgoing ? ME : OTHER;
  return {
    id: `${hash}-${type}-${JSON.stringify(asset).length}`,
    type,
    value,
    asset,
    senders: [from],
    recipients: [outgoing ? OTHER : ME],
    details: outgoing ? { sequence: BigInt(height) } : undefined,
    tx: {
      hash,
      block: blockAt(height),
      fees: 5n,
      feesPayer: from,
      date: new Date(height * 1000),
      failed: false,
    },
  } as unknown as CoreOperation;
}

type OperationInput = {
  hash: string;
  height: number;
  type: string;
  value: bigint;
  asset?: unknown;
  from?: string;
  to?: string;
  fees?: bigint;
  feesAsset?: unknown;
  feesPayer?: string | null;
  failed?: boolean;
  memo?: unknown;
  details?: Record<string, unknown>;
};

export function coreOperation(input: OperationInput, index = 0): CoreOperation {
  const { hash, height, type, value, asset = NATIVE, from = ME, to = OTHER } = input;
  const { fees = 5n, feesAsset, feesPayer = from, failed = false, memo, details } = input;
  return {
    id: `${hash}-${type}-${index}`,
    type,
    value,
    asset,
    senders: [from],
    recipients: [to],
    memo,
    details,
    tx: {
      hash,
      block: blockAt(height),
      fees,
      feesAsset,
      feesPayer: feesPayer ?? undefined,
      date: new Date(height * 1000),
      failed,
    },
  } as CoreOperation;
}

export function utxoTransaction(hash: string, height: number, inputs: Party[], outputs: Party[]) {
  return {
    id: hash,
    type: "NONE",
    senders: [],
    recipients: [],
    value: 0n,
    asset: NATIVE,
    tx: {
      hash,
      fees: 10n,
      date: new Date(height * 1000),
      failed: false,
      block: blockAt(height),
      holdings: {
        inputs,
        outputs: outputs.map((output, index) => ({ ...output, holdingId: `${hash}:${index}` })),
      },
    },
  } as unknown as CoreOperation;
}

export function newAccount({ overrides }: { overrides: Partial<Account> }): Account {
  return {
    type: "Account",
    derivationMode: "",
    index: 0,
    seedIdentifier: "seed",
    used: true,
    balance: new BigNumber(0),
    spendableBalance: new BigNumber(0),
    creationDate: new Date(0),
    lastSyncDate: new Date(0),
    blockHeight: 0,
    operationsCount: 0,
    operations: [],
    pendingOperations: [],
    subAccounts: [],
    swapHistory: [],
    balanceHistoryCache: emptyHistoryCache,
    ...overrides,
  } as Account;
}

export type Hooks = FromFamiliyRaw & ToFamiliyRaw;

export const save = (account: Account, hooks: Hooks): AccountRaw =>
  JSON.parse(JSON.stringify(toAccountRaw(account, hooks)));

export const rowsOf = ({ operations }: Account) =>
  operations.map(({ id, type, value, fee, blockHeight }) => [
    id,
    type,
    value.toFixed(),
    fee.toFixed(),
    blockHeight,
  ]);
export const hashesOf = ({ operations }: Account) => operations.map(({ hash }) => hash);

export function pendingSend(account: Account, overrides: Partial<Operation>): Operation {
  return {
    id: `${account.id}-pending-OUT`,
    hash: "pending",
    type: "OUT",
    accountId: account.id,
    value: new BigNumber(310),
    fee: new BigNumber(10),
    senders: [],
    recipients: [OTHER],
    blockHash: null,
    blockHeight: null,
    date: new Date(),
    extra: {},
    ...overrides,
  } as Operation;
}
