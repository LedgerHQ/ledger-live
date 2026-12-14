import BigNumber from "bignumber.js";
import type { Account } from "@ledgerhq/types-live";
import { getOriginalTxFeeContext } from "@ledgerhq/coin-bitcoin/rbfFees";
import { getBoundWalletAccount } from "../coinConfig";

/**
 * Original transaction fee rate (sat/vB). Used when validating RBF replacement
 * and transactionToUpdate.feePerByte is not available (e.g. not stored in operation).
 */
export const getOriginalTxFeeRateSatVb = async (
  account: Account,
  originalTxId: string,
): Promise<BigNumber | null> => {
  try {
    const { config, walletAccount } = getBoundWalletAccount(account);
    const ctx = await getOriginalTxFeeContext(config, walletAccount, originalTxId, {
      withDescendants: false,
    });
    return ctx ? ctx.oldFeeRateSatVb : null;
  } catch {
    return null;
  }
};
