import type { AnyAccountId } from "@ledgerhq/types-live";
import React, { useCallback } from "react";
import { Account, AccountListItem } from "../AccountListItem";
import { VirtualList } from "LLD/components/VirtualList";

export const AccountVirtualList = ({
  accounts,
  onClick,
  bottomComponent,
}: {
  accounts: Account[];
  onClick: (accountId: AnyAccountId) => void;
  bottomComponent?: React.ReactNode;
}) => {
  const renderAccountListItem = useCallback(
    (account: Account) => <AccountListItem onClick={() => onClick(account.id)} account={account} />,
    [onClick],
  );

  return (
    <VirtualList
      items={accounts}
      itemHeight={64}
      bottomComponent={bottomComponent}
      renderItem={renderAccountListItem}
      className="pb-40"
    />
  );
};
