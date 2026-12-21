import type { AccountOperation } from "@ledgerhq/account-module-framework";
import type { Operation as CoreOperation } from "@ledgerhq/coin-module-framework/api/types";
import type { Operation, OperationExtra, OperationExtraRaw } from "@ledgerhq/types-live";
import { adaptCoreOperationToLiveOperation } from "../utils";
import { moduleInputsOf, moduleOperationRef } from "./legacyHistory";

/**
 * In a block: the history the account lists. The module's history also holds what is not in a block
 * yet (broadcast and not seen, or in the mempool): those are pending operations.
 */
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
  accountId: string,
  op: AccountOperation,
  reviveFamilyExtra?: (extraRaw: OperationExtraRaw) => OperationExtra,
  /** The account's address: given, the row keeps its reference to the module's operation. */
  address?: string,
): Operation {
  const live = adaptCoreOperationToLiveOperation(accountId, toCoreOperation(op), reviveFamilyExtra);
  const row = op.block === null ? { ...live, blockHash: null, blockHeight: null } : live;
  if (address === undefined) return row;
  const inputs = moduleInputsOf(op);
  return {
    ...row,
    extra: {
      ...(row.extra as Record<string, unknown>),
      ...(inputs ? { inputs } : {}),
      accountModule: moduleOperationRef(op, address, row.type),
    },
  };
}
