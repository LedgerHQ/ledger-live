import {
  assignFromAccountRaw,
  assignToAccountRaw,
  fromOperationExtraRaw as polkadotFromOperationExtraRaw,
  toOperationExtraRaw as polkadotToOperationExtraRaw,
} from "@ledgerhq/coin-polkadot/serialization";
import {
  isPolkadotOperationExtra,
  isPolkadotOperationExtraRaw,
} from "@ledgerhq/coin-polkadot/types";
import type { OperationExtra, OperationExtraRaw } from "@ledgerhq/types-live";
import type { AccountRawAssignHooks } from "../../bridge/generic-coin-framework/types";

export function fromOperationExtraRaw(extraRaw: OperationExtraRaw): OperationExtra {
  if (!isPolkadotOperationExtraRaw(extraRaw)) {
    return extraRaw;
  }
  return polkadotFromOperationExtraRaw(extraRaw);
}

export function toOperationExtraRaw(extra: OperationExtra): OperationExtraRaw {
  if (!isPolkadotOperationExtra(extra)) {
    return extra;
  }
  return polkadotToOperationExtraRaw(extra);
}

export default {
  assignFromAccountRaw,
  assignToAccountRaw,
  fromOperationExtraRaw,
  toOperationExtraRaw,
} satisfies AccountRawAssignHooks;
