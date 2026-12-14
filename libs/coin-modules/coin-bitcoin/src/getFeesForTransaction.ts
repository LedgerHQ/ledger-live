import BigNumber from "bignumber.js";
import type { BitcoinInput, BitcoinOutput, Transaction } from "./types";
import { buildTransaction } from "./buildTransaction";
import { perCoinLogic } from "./logic";
import { getWalletAccount } from "./getWalletAccount";
import { maxTxSizeCeil } from "@ledgerhq/wallet-btc/utils";
import type { TransactionInfo as WalletTxInfo } from "@ledgerhq/wallet-btc/types";
import type { Account } from "@ledgerhq/types-live";
import type { BitcoinCoinConfig } from "./config";
import type { Logger } from "@ledgerhq/coin-module-framework/config";

export type TransactionFees = {
  fees: BigNumber;
  txInputs: BitcoinInput[];
  txOutputs: BitcoinOutput[];
  txSize?: number;
};

/** Fees, inputs, outputs and size of a transaction already built. */
export const getFeesFromBuiltTransaction = (
  account: Account,
  transaction: Transaction,
  walletTx: WalletTxInfo,
): TransactionFees => {
  const fees = new BigNumber(walletTx.fee).integerValue();
  const { crypto, derivationMode } = getWalletAccount(account).xpub;
  // A replacement's fee is not its rate times its size, so size the outputs it was built with.
  const txSize = maxTxSizeCeil(
    walletTx.inputs.length,
    walletTx.outputs.map(output => output.script),
    false,
    crypto,
    derivationMode,
  );
  let txInputs = walletTx.inputs.map(i => {
    return {
      address: i.address,
      value: new BigNumber(i.value),
      previousTxHash: i.output_hash,
      previousOutputIndex: i.output_index,
    };
  });
  let txOutputs = walletTx.outputs.map(o => {
    return {
      outputIndex: walletTx.outputs.indexOf(o),
      address: o.address,
      isChange: o.isChange,
      value: new BigNumber(o.value),
      hash: "",
      blockHeight: undefined,
      rbf: transaction.rbf,
    };
  });
  const perCoin = perCoinLogic[account.currency.id];

  if (perCoin) {
    const { syncReplaceAddress } = perCoin;

    if (syncReplaceAddress) {
      txInputs = txInputs.map(i => ({
        ...i,
        address: i.address && syncReplaceAddress(i.address),
      }));
      txOutputs = txOutputs.map(o => ({
        ...o,
        address: o.address && syncReplaceAddress(o.address),
      }));
    }
  }

  return {
    fees,
    txInputs,
    txOutputs,
    txSize,
  };
};

const getFeesForTransaction = async (
  config: BitcoinCoinConfig,
  logger: Logger,
  { account, transaction }: { account: Account; transaction: Transaction },
): Promise<TransactionFees> => {
  const walletTx = await buildTransaction(config, logger, account, transaction);
  return getFeesFromBuiltTransaction(account, transaction, walletTx);
};

export default getFeesForTransaction;
