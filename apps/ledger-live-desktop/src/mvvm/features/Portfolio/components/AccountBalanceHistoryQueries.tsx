import React from "react";
import { useAccountData } from "@features/platform-account-data";
import type { AccountUUID } from "@domain/entity-account";
import type { FiatCurrencyTicker } from "@domain/entity-currency-fiat";
import type { Account, PortfolioRange } from "@ledgerhq/types-live";
import { accountBalanceRevision } from "LLD/hooks/accountBalanceRevision";
import { useRefreshOnRevisionChange } from "LLD/hooks/useRefreshOnRevisionChange";
import { AccountBalanceQueries } from "LLD/features/CryptoAddresses/components/AccountBalanceQueries";
import { USE_ACCOUNT_DATA_BALANCES } from "LLD/features/CryptoAddresses/constants";
import { useBalanceHistoryRead } from "../hooks/useAccountDataPortfolioHistory";

function AccountBalanceHistoryQuery({
  account,
  accountUUID,
  range,
  countervalue,
}: Readonly<{
  account: Account;
  accountUUID: AccountUUID;
  range: PortfolioRange;
  countervalue: FiatCurrencyTicker;
}>) {
  const { refresh } = useAccountData("balanceHistory", accountUUID, {
    query: { range, countervalue },
  });
  useRefreshOnRevisionChange(refresh, accountBalanceRevision(account));
  return null;
}

export function AccountBalanceHistoryQueries({
  legacyRange = false,
}: Readonly<{ legacyRange?: boolean }>) {
  const read = useBalanceHistoryRead(legacyRange);
  if (!read) return null;

  return (
    <>
      {USE_ACCOUNT_DATA_BALANCES && <AccountBalanceQueries targets={read.targets} />}
      {read.targets.map(target => (
        <AccountBalanceHistoryQuery
          key={target.accountUUID}
          account={target.account}
          accountUUID={target.accountUUID}
          range={read.range}
          countervalue={read.countervalue}
        />
      ))}
    </>
  );
}
