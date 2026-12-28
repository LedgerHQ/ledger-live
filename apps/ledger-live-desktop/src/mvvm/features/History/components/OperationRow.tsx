import React, { useCallback, memo, Suspense } from "react";
import {
  DotIndicator,
  TableRow,
  TableCell,
  TableCellItem,
  TableCellContent,
  TableCellContentDescription,
  TableCellContentTitle,
} from "@ledgerhq/lumen-ui-react";
import { useTranslation } from "react-i18next";
import type { Operation } from "@ledgerhq/types-live";
import { getCryptoCurrencyById, type CryptoCurrency } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import TransactionalIcon from "LLD/components/TransactionalIcon";
import { useLLDCoinFamily } from "~/renderer/families";
import Discreet from "~/renderer/components/Discreet";
import { SquaredCryptoIcon } from "LLD/components/SquaredCryptoIcon";
import { BalanceCell } from "LLD/components/Cells/BalanceCell";
import { CounterValueCell } from "LLD/components/Cells/CounterValueCell";
import { getOperationTypeI18nKey } from "~/renderer/helpers/operationTypeI18nKey";
import { getAddressDirection } from "../utils/getOperationCounterpartyAddress";
import { OperationCounterpartyCell } from "./OperationCounterpartyCell";
import type { OperationRow as OperationRowType } from "../types";

type OperationRowProps = {
  readonly row: OperationRowType;
  readonly onRowClick: (row: OperationRowType) => void;
};

type TypeContentProps = {
  readonly operation: Operation;
  readonly family: string | undefined;
  readonly isUnread: boolean;
};

type TypeLabelProps = Omit<TypeContentProps, "family"> & {
  readonly typeOverride?: { i18nKey: string; amount?: string };
  readonly family: string | undefined;
};

function TypeLabel({ operation, family, isUnread, typeOverride }: TypeLabelProps) {
  const { t } = useTranslation();
  const label = operation.hasFailed
    ? t("operationDetails.failed")
    : t(typeOverride?.i18nKey ?? getOperationTypeI18nKey(operation.type, family));

  return (
    <TableCellContent>
      <TableCellContentTitle>
        <div className="inline-flex items-center gap-12">
          {label}
          {isUnread && <DotIndicator appearance="base" size="lg" data-testid="unread-indicator" />}
        </div>
      </TableCellContentTitle>
      {!operation.hasFailed && typeOverride?.amount ? (
        <TableCellContentDescription>
          <Discreet>{typeOverride.amount}</Discreet>
        </TableCellContentDescription>
      ) : null}
    </TableCellContent>
  );
}

function FamilyTypeLabel(props: TypeContentProps) {
  const specific = useLLDCoinFamily(props.family);
  return (
    <TypeLabel
      {...props}
      typeOverride={specific.operationDetails?.getTypeOverride?.(props.operation)}
    />
  );
}

function OperationRow({ row, onRowClick }: OperationRowProps) {
  const { t } = useTranslation();
  const handleClick = useCallback(() => onRowClick(row), [onRowClick, row]);
  const item = row.original;
  const { operation, currency, amount, address, type, isUnread } = item;

  const cryptoCurrency: CryptoCurrency | TokenCurrency | undefined =
    currency.type === "FiatCurrency" ? undefined : currency;
  const isToken = cryptoCurrency?.type === "TokenCurrency";
  const family = isToken
    ? getCryptoCurrencyById(cryptoCurrency.parentCurrencyId).family
    : cryptoCurrency?.family;

  const direction = getAddressDirection(type);
  const addressPrefix = address ? t(`history.address.${direction}`) : undefined;
  const iconCurrency = isToken
    ? getCryptoCurrencyById(cryptoCurrency.parentCurrencyId)
    : cryptoCurrency;

  return (
    <TableRow clickable onClick={handleClick} data-testid={`history-operation-row-${operation.id}`}>
      <TableCell data-testid="history-operation-type">
        <TableCellItem>
          {cryptoCurrency ? (
            <TransactionalIcon
              operationType={operation.type}
              isPending={item.isPending}
              hasFailed={operation.hasFailed}
              currency={cryptoCurrency}
              mediaSize={40}
            />
          ) : null}
          <Suspense
            fallback={<TypeLabel operation={operation} family={family} isUnread={isUnread} />}
          >
            <FamilyTypeLabel operation={operation} family={family} isUnread={isUnread} />
          </Suspense>
        </TableCellItem>
      </TableCell>
      <TableCell align="end" data-testid="history-operation-address">
        <TableCellItem align="end">
          <OperationCounterpartyCell item={item} prefix={addressPrefix}>
            {iconCurrency ? (
              <SquaredCryptoIcon
                ledgerId={iconCurrency.id}
                ticker={iconCurrency.ticker}
                size={20}
              />
            ) : null}
          </OperationCounterpartyCell>
        </TableCellItem>
      </TableCell>
      <TableCell align="end" data-testid="history-operation-amount">
        <BalanceCell
          currency={currency}
          balance={amount}
          alwaysShowSign
          className={amount.isNegative() ? "text-base" : "text-success"}
        />
      </TableCell>
      <TableCell align="end" data-testid="history-operation-value">
        <CounterValueCell
          currency={currency}
          balance={amount}
          date={operation.date}
          alwaysShowSign
          className="text-base"
        />
      </TableCell>
    </TableRow>
  );
}

const MemoizedOperationRow = memo(OperationRow);
export { MemoizedOperationRow as OperationRow };
