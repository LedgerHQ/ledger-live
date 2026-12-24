import type { AccountOperation } from "@ledgerhq/account-module-framework";
import type { Operation as CoreOperation } from "@ledgerhq/coin-module-framework/api/types";
import type { AccountId, Operation, OperationExtra, OperationExtraRaw } from "@ledgerhq/types-live";
import { adaptCoreOperationToLiveOperation } from "../utils";
import { moduleOperationRef, spentOutpointsOf } from "./legacyHistory";

export function isInBlock(op: AccountOperation): boolean {
  return op.block !== null && op.optimistic !== true;
}

export function toCoreOperation(op: AccountOperation): CoreOperation {
  const valueWithoutFee = op.value - op.fee;
  return {
    id: op.id,
    type: op.type,
    senders: op.senders,
    recipients: op.recipients,
    value: valueWithoutFee,
    asset: op.asset,
    ...(op.memo !== undefined ? { memo: op.memo as CoreOperation["memo"] } : {}),
    details: op.details,
    tx: {
      hash: op.hash,
      block: op.block ?? { height: 0, hash: "", time: op.date },
      fees: op.fee,
      ...(op.feesAsset ? { feesAsset: op.feesAsset } : {}),
      ...(op.feesPayer ? { feesPayer: op.feesPayer } : {}),
      date: op.date,
      failed: op.failed,
    },
  } as CoreOperation;
}

export function toLiveOperation(
  accountId: AccountId,
  op: AccountOperation,
  address: string,
  reviveFamilyExtra?: (extraRaw: OperationExtraRaw) => OperationExtra,
): Operation {
  const row = adaptCoreOperationToLiveOperation(accountId, toCoreOperation(op), reviveFamilyExtra);
  return withModuleReference(row, op, address);
}

/** The row with what the module reads back from it: its reference, and the inputs it spends. */
export function withModuleReference(
  row: Operation,
  op: AccountOperation,
  address: string,
): Operation {
  const inputs = spentOutpointsOf(op.details);
  return {
    ...row,
    extra: {
      ...(row.extra as Record<string, unknown>),
      ...(inputs ? { inputs } : {}),
      accountModule: moduleOperationRef(op, address, row.type),
    },
  };
}
