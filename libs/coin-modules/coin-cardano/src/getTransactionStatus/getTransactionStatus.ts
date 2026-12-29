import {
  AccountAwaitingSendPendingOperations,
  CardanoFeeHigh,
  CardanoFeeTooHigh,
  CardanoMemoExceededSizeError,
  CardanoNotEnoughFunds,
  CardanoSyncRequired,
} from "../errors";
import { isUtxoModelCurrent } from "../logic";
import { AddressesSanctionedError } from "@ledgerhq/ledger-wallet-framework/sanction/errors";
import { isAddressSanctioned } from "@ledgerhq/ledger-wallet-framework/sanction/index";
import { CryptoCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import { AccountBridge } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { pinConfig, type CardanoContext } from "../config";
import { validateMemo } from "../logic/validateMemo";
import { getMaxFees } from "../tuning";
import type { CardanoAccount, CardanoOutput, Transaction, TransactionStatus } from "../types";
import { getTransactionStatusByTransactionMode } from "./handler";

export const buildGetTransactionStatus =
  (
    context: CardanoContext,
  ): AccountBridge<Transaction, CardanoAccount, TransactionStatus>["getTransactionStatus"] =>
  async (account, transaction) => {
    if (account.pendingOperations.length > 0) {
      throw new AccountAwaitingSendPendingOperations();
    }

    if (!isUtxoModelCurrent(account.cardanoResources)) {
      return {
        errors: { amount: new CardanoSyncRequired() },
        warnings: {},
        estimatedFees: new BigNumber(0),
        amount: new BigNumber(transaction.amount),
        totalSpent: new BigNumber(transaction.amount),
      };
    }

    const isStakingWithoutUtxo =
      account.cardanoResources.utxos.length === 0 &&
      transaction.mode !== "send" &&
      transaction.mode !== "claimReward";
    if (isStakingWithoutUtxo) {
      const errors = {
        amount: new CardanoNotEnoughFunds(),
      };
      return Promise.resolve({
        errors,
        warnings: {},
        estimatedFees: new BigNumber(0),
        amount: new BigNumber(transaction.amount),
        totalSpent: new BigNumber(transaction.amount),
      });
    }

    const sanctionedAddressesOnUtxos = await findSanctionedAddressesOnUtxos(
      account.currency,
      account.cardanoResources.utxos,
    );
    if (sanctionedAddressesOnUtxos.length > 0) {
      const errors = {
        sender: new AddressesSanctionedError("AddressesSanctionedError", {
          addresses: sanctionedAddressesOnUtxos,
        }),
      };
      return Promise.resolve({
        errors,
        warnings: {},
        estimatedFees: new BigNumber(0),
        amount: new BigNumber(transaction.amount),
        totalSpent: new BigNumber(transaction.amount),
      });
    }

    const config = await context.config(account.currency.id);
    const maxFees = getMaxFees(config);
    const txStatus = await getTransactionStatusByTransactionMode(
      pinConfig(context, config),
      account,
      transaction,
    );

    if (txStatus.estimatedFees.gt(maxFees.error)) {
      throw new CardanoFeeTooHigh();
    } else if (txStatus.estimatedFees.gt(maxFees.warning)) {
      txStatus.warnings.feeTooHigh = new CardanoFeeHigh();
    }

    if (!validateMemo(transaction.memo)) {
      txStatus.errors.transaction = new CardanoMemoExceededSizeError();
    }

    return txStatus;
  };

async function findSanctionedAddressesOnUtxos(
  currency: CryptoCurrency,
  utxos: CardanoOutput[],
): Promise<string[]> {
  const sanctionedAddresses = [];
  for (const utxo of utxos) {
    if (utxo?.address) {
      const addressIsSanctioned = await isAddressSanctioned(currency, utxo.address);
      if (addressIsSanctioned) {
        sanctionedAddresses.push(utxo.address);
      }
    }
  }

  return sanctionedAddresses;
}
