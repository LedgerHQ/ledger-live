import type { AccountIntent } from "@ledgerhq/account-module-framework";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";
import type { TxData } from "@ledgerhq/coin-module-framework/api/types";
import type { Account } from "@ledgerhq/types-live";
import type { GenericTransaction } from "../types";
import { transactionToIntent } from "../utils";
import { isUtxoAccount } from "./host";

const LEFT_TO_THE_MODULE = undefined as unknown as TxData;

/** The intent of an account: the account module sets the sender, and the sequence or the inputs. */
export function toAccountIntent(
  account: Account,
  transaction: GenericTransaction,
  computeIntentType: BridgeApi["computeIntentType"],
  buildIntentData: BridgeApi["buildIntentData"],
): AccountIntent<never> {
  const {
    sender: _sender,
    sequence,
    data,
    ...intent
  } = transactionToIntent(
    account,
    transaction,
    computeIntentType,
    () => LEFT_TO_THE_MODULE,
    buildIntentData,
  );
  const setsSequence =
    typeof sequence === "bigint" &&
    sequence >= 0n &&
    !isUtxoAccount(account.currency, account.xpub);
  return {
    ...intent,
    ...(setsSequence ? { sequence } : {}),
    ...(data === undefined ? {} : { data }),
  } as AccountIntent<never>;
}
