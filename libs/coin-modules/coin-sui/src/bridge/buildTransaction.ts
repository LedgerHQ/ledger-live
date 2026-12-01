import type { DeviceModelId } from "@ledgerhq/devices";
import { findSubAccountById } from "@ledgerhq/ledger-wallet-framework/account/helpers";
import { resolveContext, type SuiContext } from "../config";
import { craftTransaction } from "../logic";
import { DEFAULT_COIN_TYPE, toSuiAsset } from "../network/sdk";
import getResolution from "../signer/getResolution";
import type { SuiAccount, Transaction } from "../types";

/**
 * @param {Account} account
 * @param {Transaction} transaction
 */
export const makeBuildTransaction =
  (context: SuiContext) =>
  async (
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
      await resolveContext(context, account.currency.id),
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
