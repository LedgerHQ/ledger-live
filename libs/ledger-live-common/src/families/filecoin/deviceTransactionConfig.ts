import { Methods } from "@ledgerhq/coin-filecoin/bridge/utils";
import legacyDeviceTransactionConfig, {
  type DeviceTransactionField,
} from "@ledgerhq/coin-filecoin/deviceTransactionConfig";
import { FILECOIN_GAS_LIMIT_PARAMETER } from "@ledgerhq/coin-filecoin/logic/transaction/estimateFees";
import { isFilEthAddress, validateAddress } from "@ledgerhq/coin-filecoin/network";
import type {
  Transaction as LegacyTransaction,
  TransactionStatus,
} from "@ledgerhq/coin-filecoin/types/index";
import type { Account, AccountLike } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import type { GenericTransaction } from "../../bridge/generic-coin-framework/types";
import { type FilecoinTransaction, isLegacyTransaction } from "./transaction";

// The method craftTransaction signs: InvokeEVM for a token or an f410/0x recipient, else Transfer.
function genericMethod(transaction: GenericTransaction, account: AccountLike): number {
  if (account.type === "TokenAccount") return Methods.InvokeEVM;
  const recipient = validateAddress(transaction.recipient);
  return recipient.isValid && isFilEthAddress(recipient.parsedAddress)
    ? Methods.InvokeEVM
    : Methods.Transfer;
}

function gasParameter(transaction: GenericTransaction, key: string): BigNumber {
  const value = transaction.feeParameters?.[key];
  return new BigNumber(typeof value === "string" || typeof value === "number" ? value : 0);
}

// Shows the gas of the last estimation, which is the gas signed on the generic path.
function asLegacyTransaction(
  transaction: GenericTransaction,
  account: AccountLike,
): LegacyTransaction {
  return {
    ...transaction,
    family: "filecoin",
    method: genericMethod(transaction, account),
    version: 0,
    nonce: 0,
    gasFeeCap: gasParameter(transaction, "gasFeeCap"),
    gasLimit: gasParameter(transaction, FILECOIN_GAS_LIMIT_PARAMETER),
    gasPremium: gasParameter(transaction, "gasPremium"),
  };
}

async function getDeviceTransactionConfig(input: {
  account: AccountLike;
  parentAccount: Account | null | undefined;
  transaction: FilecoinTransaction;
  status: TransactionStatus;
}): Promise<Array<DeviceTransactionField>> {
  const transaction = isLegacyTransaction(input.transaction)
    ? input.transaction
    : asLegacyTransaction(input.transaction, input.account);
  return legacyDeviceTransactionConfig({ ...input, transaction });
}

export default getDeviceTransactionConfig;
