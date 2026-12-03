import React from "react";
import { useFeature } from "@features/platform-feature-flags";
import { useAddressDisplay } from "LLD/hooks/useAddressDisplay";
import { OperationCounterpartyCellView } from "LLD/features/History/components/OperationCounterpartyCell/OperationCounterpartyCellView";
import type { TransactionItem } from "./transactionItems";

type Props = Readonly<{
  item: TransactionItem;
  accountAddress: string | undefined;
  prefix?: string;
  children?: React.ReactNode;
}>;

export const TransactionCounterpartyCell = ({ item, accountAddress, prefix, children }: Props) => {
  const isPayTabEnabled = !!useFeature("lwdPayTab")?.enabled;
  const currencyId =
    item.currency.type === "TokenCurrency" ? item.currency.parentCurrencyId : item.currency.id;
  const { displayName, contactAddressLabel } = useAddressDisplay(
    item.address || accountAddress || "",
    currencyId,
    { includeContacts: isPayTabEnabled },
  );

  return (
    <OperationCounterpartyCellView
      displayName={displayName}
      contactAddressLabel={contactAddressLabel}
      prefix={prefix}
    >
      {children}
    </OperationCounterpartyCellView>
  );
};
