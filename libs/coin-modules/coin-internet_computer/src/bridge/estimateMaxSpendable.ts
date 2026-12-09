import { AccountBridge } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import type { IcpContext } from "../config";
import { getTransferFee } from "../tuning";
import { TRANSFER_TYPES, type Transaction } from "../types";

/**
 * The account bridge's `estimateMaxSpendable`. A transfer pays the config's fee, not the one the
 * transaction carries: a new or stale transaction may hold another, and signing refuses it.
 */
export const buildEstimateMaxSpendable =
  (context: IcpContext): AccountBridge<Transaction>["estimateMaxSpendable"] =>
  async ({ account, transaction }) => {
    const isTransfer = !transaction || TRANSFER_TYPES.has(transaction.type);
    const fees = isTransfer
      ? new BigNumber(getTransferFee(await context.config()).toString())
      : new BigNumber(0);

    const maxSpendable = account.balance.minus(fees);
    return maxSpendable.isLessThan(0) ? new BigNumber(0) : maxSpendable;
  };
