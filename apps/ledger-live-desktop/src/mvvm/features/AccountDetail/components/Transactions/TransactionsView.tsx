import React from "react";
import {
  Subheader,
  SubheaderRow,
  SubheaderShowMore,
  SubheaderTitle,
  Table,
  TableBody,
  TableRoot,
} from "@ledgerhq/lumen-ui-react";
import { HistoryTableHeader } from "LLD/features/History/components/HistoryTableHeader";
import { TransactionRow } from "./TransactionRow";
import type { TransactionItem } from "./transactionItems";

export type TransactionsViewProps = Readonly<{
  title: string;
  testIdPrefix: string;
  items: readonly TransactionItem[];
  accountAddress: string | undefined;
  onRowClick: (item: TransactionItem) => void;
  onSeeAll: () => void;
}>;

export function TransactionsView({
  title,
  testIdPrefix,
  items,
  accountAddress,
  onRowClick,
  onSeeAll,
}: TransactionsViewProps) {
  return (
    <div className="flex flex-col gap-12" data-testid={`${testIdPrefix}-section`}>
      <Subheader>
        <SubheaderRow onClick={onSeeAll} data-testid={`${testIdPrefix}-header`}>
          <SubheaderTitle>{title}</SubheaderTitle>
          <SubheaderShowMore />
        </SubheaderRow>
      </Subheader>

      <div>
        <TableRoot appearance="plain" className="w-full overflow-hidden">
          <Table>
            <HistoryTableHeader />
            <TableBody>
              {items.map(item => (
                <TransactionRow
                  key={item.id}
                  item={item}
                  accountAddress={accountAddress}
                  onRowClick={onRowClick}
                />
              ))}
            </TableBody>
          </Table>
        </TableRoot>
      </div>
    </div>
  );
}
