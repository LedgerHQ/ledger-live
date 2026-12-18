import type { AccountIntent } from "@ledgerhq/account-module-framework";
import type { TxData } from "@ledgerhq/coin-module-framework/api/types";
import type { Account } from "@ledgerhq/types-live";
import type { GenericTransaction } from "../types";
import { transactionToIntent } from "../utils";

const LEFT_TO_THE_COIN_MODULE = undefined as unknown as TxData;

export function toAccountIntent(
  account: Account,
  transaction: GenericTransaction,
  computeIntentType?: Parameters<typeof transactionToIntent>[2],
  buildIntentData?: Parameters<typeof transactionToIntent>[4],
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
    () => LEFT_TO_THE_COIN_MODULE,
    buildIntentData,
  );
  return {
    ...intent,
    ...(typeof sequence === "bigint" && sequence >= 0n ? { sequence } : {}),
    ...(data === undefined ? {} : { data }),
  } as AccountIntent<never>;
}

export function inputPathsOf(details: Record<string, unknown> | undefined): {
  inputPaths?: string[];
} {
  const inputPaths = details?.["inputPaths"];
  return Array.isArray(inputPaths) ? { inputPaths: inputPaths as string[] } : {};
}

export function sequenceOf(details: Record<string, unknown> | undefined): bigint | undefined {
  const sequence = details?.["sequence"];
  if (typeof sequence === "bigint") return sequence;
  if (typeof sequence === "string" && /^\d+$/.test(sequence)) return BigInt(sequence);
  return undefined;
}
