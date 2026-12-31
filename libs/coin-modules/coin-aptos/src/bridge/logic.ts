import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import {
  encodeTokenAccountId,
  findSubAccountById,
  isTokenAccount,
} from "@ledgerhq/ledger-wallet-framework/account/index";
import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import type {
  Account,
  AccountLike,
  Operation,
  OperationType,
  TokenAccount,
  AccountId,
} from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import {
  APTOS_ASSET_ID,
  OP_TYPE,
  DEFAULT_GAS,
  DEFAULT_GAS_PRICE,
  APTOS_ASSET_FUNGIBLE_ID,
} from "../constants";
import { calculateAmount } from "../logic/calculateAmount";
import { compareAddress, getCoinAndAmounts } from "../logic/getCoinAndAmounts";
import { getFunctionAddress } from "../logic/getFunctionAddress";
import { processRecipients } from "../logic/processRecipients";
import {
  convertFunctionPayloadResponseToInputEntryFunctionData,
  getTransactionSender,
} from "../logic/transactionsToOperations";
import { getFeesPayer } from "../logic/transactionPayload";
import type { AptosAccount, AptosTransaction, Transaction } from "../types";

export const getMaxSendBalance = (
  account: AccountLike<AptosAccount>,
  parentAccount?: AptosAccount,
  gas?: BigNumber,
  gasPrice?: BigNumber,
): BigNumber => {
  gas = gas ?? BigNumber(DEFAULT_GAS);
  gasPrice = gasPrice ?? BigNumber(DEFAULT_GAS_PRICE);

  const totalGas = gas.multipliedBy(gasPrice);

  return parentAccount
    ? account.spendableBalance
    : getMaxSendBalanceFromAccount(account as Account, totalGas);
};

const getMaxSendBalanceFromAccount = (account: Account, totalGas: BigNumber) =>
  account.spendableBalance.gt(totalGas)
    ? account.spendableBalance.minus(totalGas)
    : new BigNumber(0);

export const getBlankOperation = (
  tx: AptosTransaction,
  id: AccountId,
): Operation<Record<string, string>> => ({
  id: "",
  hash: tx.hash,
  type: "" as OperationType,
  value: new BigNumber(0),
  fee: new BigNumber(0),
  blockHash: tx.block?.hash,
  blockHeight: tx.block?.height,
  senders: [] as string[],
  recipients: [] as string[],
  accountId: id,
  date: new Date(parseInt(tx.timestamp) / 1000),
  extra: { version: tx.version },
  transactionSequenceNumber: new BigNumber(parseInt(tx.sequence_number)),
  hasFailed: false,
});

const getFeesOperation = (
  op: Operation,
  accountId: AccountId,
  tx: AptosTransaction,
): Operation => ({
  ...op,
  id: encodeOperationId(accountId, tx.hash, OP_TYPE.OUT),
  accountId,
  senders: [getFeesPayer(tx)],
  value: op.fee,
  type: "FEES",
});

export const txsToOps = async (
  info: { address: string },
  id: AccountId,
  txs: (AptosTransaction | null)[],
): Promise<[Operation[], Operation[], Operation[]]> => {
  const { address } = info;
  const ops: Operation[] = [];
  const opsTokens: Operation[] = [];
  const opsStaking: Operation[] = [];

  for (const tx of txs) {
    if (tx !== null) {
      const payload = convertFunctionPayloadResponseToInputEntryFunctionData(tx.payload);

      if (!payload) {
        continue;
      }

      const function_address = getFunctionAddress(payload);

      if (!function_address) {
        continue; // skip transaction without functions in payload
      }

      const op: Operation = getBlankOperation(tx, id);
      op.fee = new BigNumber(tx.gas_used).multipliedBy(new BigNumber(tx.gas_unit_price));

      const { coin_id, amount_in, amount_out, type } = getCoinAndAmounts(tx, address);
      const sender = getTransactionSender(tx, address, amount_in);
      op.value = calculateAmount(sender, address, amount_in, amount_out);
      const direction = compareAddress(sender, address) ? OP_TYPE.OUT : OP_TYPE.IN;
      op.type = type === OP_TYPE.UNKNOWN ? direction : type;
      op.senders.push(sender);
      op.hasFailed = !tx.success;
      op.id = encodeOperationId(op.accountId, tx.hash, op.type);

      processRecipients(payload, address, op, function_address);

      if (op.value.isZero()) {
        // skip transaction that result no Aptos change
        op.type = OP_TYPE.UNKNOWN;
      }

      if (
        op.type === OP_TYPE.STAKE ||
        op.type === OP_TYPE.UNSTAKE ||
        op.type === OP_TYPE.WITHDRAW
      ) {
        ops.push(op);
        opsStaking.push(op);
      } else if (op.type !== OP_TYPE.UNKNOWN && coin_id !== null) {
        const paidFees = compareAddress(getFeesPayer(tx), address);
        if (coin_id === APTOS_ASSET_ID || coin_id === APTOS_ASSET_FUNGIBLE_ID) {
          ops.push(op);
          if (paidFees && op.type === OP_TYPE.IN) {
            ops.push(getFeesOperation(op, id, tx));
          }
        } else {
          const token = await getCryptoAssetsStore().findTokenByAddressInCurrency(
            coin_id.toLowerCase(),
            "aptos",
          );
          if (token !== undefined) {
            const tokenAccountId = encodeTokenAccountId(id, token);
            op.accountId = tokenAccountId;
            opsTokens.push(op);

            if (paidFees) {
              ops.push(getFeesOperation(op, tokenAccountId.split("+")[0], tx));
            }
          }
        }
      }
    }
  }

  return [ops, opsTokens, opsStaking];
};

export function getTokenAccount(
  account: Account,
  transaction: Transaction,
): TokenAccount | undefined {
  const tokenAccount = findSubAccountById(account, transaction.subAccountId ?? "");
  const fromTokenAccount = tokenAccount && isTokenAccount(tokenAccount);
  return fromTokenAccount ? tokenAccount : undefined;
}
