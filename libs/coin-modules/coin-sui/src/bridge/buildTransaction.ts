import type { DeviceModelId } from "@ledgerhq/devices";
import { findSubAccountById } from "@ledgerhq/ledger-wallet-framework/account/helpers";
import type { SuiResolvedContext } from "../config";
import { craftTransaction } from "../logic";
import { DEFAULT_COIN_TYPE, toSuiAsset } from "../network/sdk";
import getResolution from "../signer/getResolution";
import type { SuiAccount, Transaction } from "../types";

/**
 * Crafts the account's transaction. The caller resolves the context once, so the build and the
 * device signing that follows read the same coin config.
 */
export const buildTransaction = async (
  context: SuiResolvedContext,
  account: SuiAccount,
  transaction: Transaction,
  withObjects?: boolean,
  deviceModelId?: DeviceModelId,
  certificateSignatureKind?: "prod" | "test",
) => {
  const {
    amount,
    mode,
    recipient,
    subAccountId,
    useAllAmount = false,
    stakedSuiId = "",
  } = transaction;
  const { freshAddress } = account;
  const subAccount = findSubAccountById(account, subAccountId ?? "");
  const asset = toSuiAsset(subAccount?.token.contractAddress ?? DEFAULT_COIN_TYPE);
  const resolution = getResolution(transaction, deviceModelId, certificateSignatureKind);

  return craftTransaction(
    context,
    {
      intentType: "transaction",
      amount: BigInt(amount.toString()),
      asset,
      recipient,
      sender: freshAddress,
      type: mode,
      useAllAmount,
      stakedSuiId,
      currencyId: account.currency.id,
    },
    withObjects,
    resolution,
  );
};
