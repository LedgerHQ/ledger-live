import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";
import {
  buildZcashIntentData,
  describeZcashOptimisticOperation,
} from "@ledgerhq/coin-zcash/bridge/intentData";
import type { Transaction, ZcashAccount } from "@ledgerhq/coin-zcash/types/bridge";

/**
 * The Zcash hooks of the generic coin framework. The intent payload is built from the
 * account (UTXOs, notes, keys), which an address carries none of; the pending row records
 * what the send spent, so the next send does not spend it again.
 */
export default function zcashBridge(): BridgeApi {
  return {
    buildIntentData: (transaction, account) =>
      buildZcashIntentData(account as ZcashAccount, transaction as unknown as Transaction),
    describeOptimisticOperation: (_mode, account, transaction) =>
      describeZcashOptimisticOperation(account as ZcashAccount, transaction as never),
  };
}
