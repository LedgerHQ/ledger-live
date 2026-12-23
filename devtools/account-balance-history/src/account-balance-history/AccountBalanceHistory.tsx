import React from "react";
import { AccountTitle, BalanceHistoryView, Section } from "@devtools/account-bricks";
import type { AccountBalanceHistoryToolProps } from "../types";

function AccountBalanceHistory({
  ranges,
  range,
  onRangeChange,
  accounts,
  onRead,
  onReadAll,
  fiat,
  countervalue,
  onCountervalueChange,
}: AccountBalanceHistoryToolProps) {
  return (
    <div className="flex flex-col h-full overflow-hidden select-text">
      <div className="px-16 py-8 border-b border-base flex items-center gap-12 flex-shrink-0">
        <span className="flex-1 body-3 text-muted">
          {accounts.length} {accounts.length === 1 ? "account" : "accounts"}
        </span>
        <label className="body-3 text-muted flex items-center gap-4">
          Range
          <select
            value={range}
            onChange={event => onRangeChange(event.target.value)}
            className="body-3 text-base"
          >
            {ranges.map(option => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <label
          className="flex items-center gap-4 body-3 text-muted"
          title="The app's countervalue: change it in Settings"
        >
          <input
            type="checkbox"
            checked={countervalue}
            onChange={event => onCountervalueChange(event.target.checked)}
          />
          {fiat}
        </label>
        <button type="button" onClick={onReadAll} className="body-3-semi-bold text-base">
          Read all
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {accounts.length === 0 ? (
          <div className="px-16 py-10 body-3 text-muted">No account in the accounts slice.</div>
        ) : null}
        {accounts.map(account => (
          <Section
            key={account.accountUUID}
            title={
              <AccountTitle accountUUID={account.accountUUID} descriptor={account.descriptor} />
            }
            read={account}
            onRead={() => onRead(account.accountUUID)}
          >
            {account.series ? <BalanceHistoryView series={account.series} /> : null}
          </Section>
        ))}
      </div>
    </div>
  );
}

export default AccountBalanceHistory;
