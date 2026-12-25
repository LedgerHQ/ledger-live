import { useState } from "react";
import { AccountTitle, OperationView, operationRead, Section } from "@devtools/account-bricks";
import type { AccountOperationToolProps, AccountOperationToolQuery } from "../types";

/** The form's options, the empty ones left out. */
function queryOf(
  limit: string,
  filterAsset: string,
  countervalue: boolean,
): AccountOperationToolQuery {
  const count = Number.parseInt(limit, 10);
  return {
    ...(count > 0 ? { limit: count } : {}),
    ...(filterAsset.trim() ? { filterAsset: filterAsset.trim() } : {}),
    ...(countervalue ? { countervalue } : {}),
  };
}

function AccountOperation({
  accounts,
  assetIds,
  fiat,
  onRead,
  onReadMore,
  onReadAll,
  onReadAccount,
}: AccountOperationToolProps) {
  const [limit, setLimit] = useState("");
  const [filterAsset, setFilterAsset] = useState("");
  const [countervalue, setCountervalue] = useState(false);
  return (
    <div className="flex flex-col h-full overflow-hidden select-text">
      <div className="px-16 py-8 border-b border-base flex items-center gap-8 flex-shrink-0">
        <span className="flex-1 body-3 text-muted">
          {accounts.length} {accounts.length === 1 ? "account" : "accounts"}
        </span>
        <input
          aria-label="Limit"
          type="number"
          min={1}
          placeholder="limit"
          value={limit}
          onChange={event => setLimit(event.target.value)}
          className="w-64 font-mono"
        />
        <input
          aria-label="Filter asset"
          list="account-operation-assets"
          placeholder="filter asset"
          value={filterAsset}
          onChange={event => setFilterAsset(event.target.value)}
          className="w-176 font-mono"
        />
        <datalist id="account-operation-assets">
          {assetIds.map(assetId => (
            <option key={assetId} value={assetId}>
              {assetId}
            </option>
          ))}
        </datalist>
        <label
          className="flex items-center gap-4 body-3 text-muted"
          title="The app's countervalue: change it in Settings"
        >
          <input
            type="checkbox"
            checked={countervalue}
            onChange={event => setCountervalue(event.target.checked)}
          />
          {fiat}
        </label>
        <button
          type="button"
          onClick={() => onReadAll(queryOf(limit, filterAsset, countervalue))}
          className="body-3-semi-bold text-base"
        >
          Read all
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {accounts.length === 0 ? (
          <div className="px-16 py-10 body-3 text-muted">No account in the accounts slice.</div>
        ) : null}
        {accounts.map(({ accountUUID, descriptor, windows }) => (
          <Section
            key={accountUUID}
            title={<AccountTitle accountUUID={accountUUID} descriptor={descriptor} />}
            read={operationRead(windows)}
            onRead={() => onReadAccount(accountUUID, queryOf(limit, filterAsset, countervalue))}
            keepMounted
          >
            <OperationView
              windows={windows}
              onRead={queryKey => onRead(accountUUID, queryKey)}
              onReadMore={queryKey => onReadMore(accountUUID, queryKey)}
            />
          </Section>
        ))}
      </div>
    </div>
  );
}

export default AccountOperation;
