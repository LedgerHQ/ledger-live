import BigNumber from "bignumber.js";
import {
  OPERATION_TYPE_IN_FAMILY,
  OPERATION_TYPE_OUT_FAMILY,
  OPERATION_TYPE_STAKE_FAMILY,
} from "@ledgerhq/ledger-wallet-framework/operation";
import type { AccountOperation } from "@domain/entity-account-operation";
import { getCryptoCurrencyById, type CryptoCurrency } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { getAddressDirection } from "LLD/features/History/utils/getOperationCounterpartyAddress";
import { isOperationUnread } from "LLD/features/History/utils/historyOperationItems";

export type TransactionItem = Readonly<{
  id: string;
  assetId: string;
  type: AccountOperation["type"];
  hasFailed: boolean;
  date: Date;
  currency: CryptoCurrency | TokenCurrency;
  family: string;
  amount: BigNumber;
  address: string;
  isPending: boolean;
  isUnread: boolean;
}>;

type Options = Readonly<{
  currencies: ReadonlyMap<string, CryptoCurrency | TokenCurrency>;
  lastSeenTs: number | null;
  poisoningFamilies: readonly string[] | null;
}>;

export function signedOperationAmount({
  type,
  value,
  fee,
}: Readonly<{ type: AccountOperation["type"]; value: string; fee: string }>): BigNumber {
  if (OPERATION_TYPE_IN_FAMILY.includes(type)) return new BigNumber(value);
  if (OPERATION_TYPE_OUT_FAMILY.includes(type)) return new BigNumber(value).negated();
  if (OPERATION_TYPE_STAKE_FAMILY.includes(type)) return new BigNumber(fee).negated();
  return new BigNumber(0);
}

export function counterpartyAddressOf({
  type,
  senders,
  recipients,
}: Readonly<{
  type: AccountOperation["type"];
  senders: readonly string[];
  recipients: readonly string[];
}>): string {
  const counterparties = getAddressDirection(type) === "from" ? senders : recipients;
  return counterparties[0] ?? "";
}

const familyOf = (currency: CryptoCurrency | TokenCurrency): string =>
  currency.type === "TokenCurrency"
    ? getCryptoCurrencyById(currency.parentCurrencyId).family
    : currency.family;

const isZeroValueTokenTransfer = (
  { value }: AccountOperation,
  currency: CryptoCurrency | TokenCurrency,
  poisoningFamilies: readonly string[] | null,
): boolean =>
  poisoningFamilies !== null &&
  currency.type === "TokenCurrency" &&
  value === "0" &&
  poisoningFamilies.includes(familyOf(currency));

export function buildTransactionItems(
  operations: readonly AccountOperation[],
  { currencies, lastSeenTs, poisoningFamilies }: Options,
): TransactionItem[] {
  return operations.flatMap(operation => {
    const currency = currencies.get(operation.assetId);
    if (!currency || isZeroValueTokenTransfer(operation, currency, poisoningFamilies)) return [];
    const date = new Date(operation.date);
    return [
      {
        id: operation.id,
        assetId: operation.assetId,
        type: operation.type,
        hasFailed: operation.hasFailed === true,
        date,
        currency,
        family: familyOf(currency),
        amount: signedOperationAmount(operation),
        address: counterpartyAddressOf(operation),
        isPending: !operation.confirmed,
        isUnread: isOperationUnread(date, lastSeenTs),
      },
    ];
  });
}
