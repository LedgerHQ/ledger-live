import React, { memo, useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  DotIndicator,
  TableCell,
  TableCellContent,
  TableCellContentTitle,
  TableCellItem,
  TableRow,
} from "@ledgerhq/lumen-ui-react";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { BalanceCell } from "LLD/components/Cells/BalanceCell";
import { CounterValueCell } from "LLD/components/Cells/CounterValueCell";
import { SquaredCryptoIcon } from "LLD/components/SquaredCryptoIcon";
import TransactionalIcon from "LLD/components/TransactionalIcon";
import { getAddressDirection } from "LLD/features/History/utils/getOperationCounterpartyAddress";
import { getOperationTypeI18nKey } from "~/renderer/helpers/operationTypeI18nKey";
import { TransactionCounterpartyCell } from "./TransactionCounterpartyCell";
import type { TransactionItem } from "./transactionItems";

type Props = Readonly<{
  item: TransactionItem;
  accountAddress: string | undefined;
  onRowClick: (item: TransactionItem) => void;
}>;

function TransactionRow({ item, accountAddress, onRowClick }: Props) {
  const { t } = useTranslation();
  const handleClick = useCallback(() => onRowClick(item), [onRowClick, item]);
  const { currency, amount, address, type, isUnread, hasFailed, family } = item;

  const typeLabel = hasFailed
    ? t("operationDetails.failed")
    : t(getOperationTypeI18nKey(type, family));
  const addressPrefix = address ? t(`history.address.${getAddressDirection(type)}`) : undefined;
  const iconCurrency =
    currency.type === "TokenCurrency" ? getCryptoCurrencyById(currency.parentCurrencyId) : currency;

  return (
    <TableRow clickable onClick={handleClick} data-testid={`history-operation-row-${item.id}`}>
      <TableCell data-testid="history-operation-type">
        <TableCellItem>
          <TransactionalIcon
            operationType={type}
            isPending={item.isPending}
            hasFailed={hasFailed}
            currency={currency}
            mediaSize={40}
          />
          <TableCellContent>
            <TableCellContentTitle>
              <div className="inline-flex items-center gap-12">
                {typeLabel}
                {isUnread && (
                  <DotIndicator appearance="base" size="lg" data-testid="unread-indicator" />
                )}
              </div>
            </TableCellContentTitle>
          </TableCellContent>
        </TableCellItem>
      </TableCell>
      <TableCell align="end" data-testid="history-operation-address">
        <TableCellItem align="end">
          <TransactionCounterpartyCell
            item={item}
            accountAddress={accountAddress}
            prefix={addressPrefix}
          >
            <SquaredCryptoIcon ledgerId={iconCurrency.id} ticker={iconCurrency.ticker} size={20} />
          </TransactionCounterpartyCell>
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
          date={item.date}
          alwaysShowSign
          className="text-base"
        />
      </TableCell>
    </TableRow>
  );
}

const MemoizedTransactionRow = memo(TransactionRow);
export { MemoizedTransactionRow as TransactionRow };
