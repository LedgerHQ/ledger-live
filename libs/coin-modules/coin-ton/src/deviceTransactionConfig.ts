import { formatCurrencyUnit } from "@ledgerhq/coin-module-framework/currencies/index";
import {
  getAccountCurrency,
  isTokenAccount,
} from "@ledgerhq/ledger-wallet-framework/account/index";
import { CommonDeviceTransactionField as DeviceTransactionField } from "@ledgerhq/ledger-wallet-framework/transaction/common";
import type { Account, AccountLike } from "@ledgerhq/types-live";
import { fromNano } from "@ton/core";
import BigNumber from "bignumber.js";
import type { TonContext } from "./config";
import { getJettonTransferMaxFee } from "./tuning";
import type { Transaction, TransactionStatus } from "./types";

type DeviceTransactionConfigInput = {
  account: AccountLike;
  parentAccount: Account | null | undefined;
  transaction: Transaction;
  status: TransactionStatus;
};

const mainCurrencyId = ({ account, parentAccount }: DeviceTransactionConfigInput): string =>
  parentAccount?.currency.id ??
  (isTokenAccount(account) ? account.token.parentCurrencyId : getAccountCurrency(account).id);

export const makeGetDeviceTransactionConfig =
  (context: TonContext) =>
  async (input: DeviceTransactionConfigInput): Promise<Array<DeviceTransactionField>> => {
    const fields: Array<DeviceTransactionField> = [];
    const tokenTransfer = Boolean(input.account && isTokenAccount(input.account));

    fields.push({
      type: "address",
      label: "To",
      address: input.transaction.recipient,
    });

    if (tokenTransfer) {
      const maxFee = getJettonTransferMaxFee(await context.config(mainCurrencyId(input)));
      fields.push({
        type: "text",
        label: "Jetton amount",
        value: formatCurrencyUnit(
          getAccountCurrency(input.account).units[0],
          input.transaction.amount,
          {
            showCode: true,
            disableRounding: true,
          },
        ),
      });
      fields.push({
        type: "text",
        label: "Amount",
        value: input.parentAccount
          ? formatCurrencyUnit(
              getAccountCurrency(input.parentAccount).units[0],
              BigNumber(maxFee.toString()),
              {
                showCode: true,
                disableRounding: true,
              },
            )
          : fromNano(maxFee),
      });
    } else {
      if (input.transaction.useAllAmount) {
        fields.push({
          type: "text",
          label: "Amount",
          value: "ALL YOUR TONs",
        });
      } else {
        fields.push({
          type: "amount",
          label: "Amount",
        });
      }
      fields.push({
        type: "fees",
        label: "Fee",
      });
    }

    if (!input.transaction.comment.isEncrypted && input.transaction.comment.text) {
      fields.push({
        type: "text",
        label: "Comment",
        value: input.transaction.comment.text,
      });
    }

    return fields;
  };
