import React, { useState } from "react";
import type { AccountToolProps } from "../types";
import {
  BalanceHistorySection,
  BalanceSection,
  ExistenceSection,
  GateSection,
  OperationSection,
  ReceiveSection,
  StakingSection,
} from "./sections";

/** Keeps the ends of a long segment (an xpub, an address): `Ltub2ZCv....YJB`. */
const shorten = (descriptor: string) =>
  descriptor
    .split(":")
    .map(part => (part.length > 16 ? `${part.slice(0, 8)}....${part.slice(-6)}` : part))
    .join(":");

function Account(props: AccountToolProps) {
  const [selected, setSelected] = useState<string>();
  const [checkedAsset, setCheckedAsset] = useState<string>();
  const accountUUID =
    props.accounts.find(a => a.accountUUID === selected)?.accountUUID ??
    props.accounts[0]?.accountUUID;

  const heldAssets = props.balance.accounts.find(a => a.accountUUID === accountUUID)?.rows;
  const asset = heldAssets?.some(row => row.assetId === checkedAsset) ? checkedAsset : undefined;

  return (
    <div className="flex flex-col h-full overflow-y-auto select-text">
      <div className="sticky top-0 z-10 bg-canvas px-16 py-8 border-b border-base">
        <select
          aria-label="Account"
          value={accountUUID ?? ""}
          onChange={e => {
            setSelected(e.target.value);
            setCheckedAsset(undefined);
          }}
          className="w-full bg-base border border-base rounded px-8 py-4 body-3 font-mono text-base"
        >
          {props.accounts.map(account => (
            <option key={account.accountUUID} value={account.accountUUID}>
              {`${account.name ?? "Account"} • ${shorten(account.descriptor)} • ${account.accountUUID}`}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-8 mt-6 body-3 text-muted">
          With {props.balanceHistory.fiat} values
          <input
            type="checkbox"
            checked={props.balanceHistory.countervalue}
            onChange={e => props.balanceHistory.onCountervalueChange(e.target.checked)}
          />
        </label>
      </div>
      {accountUUID === undefined ? (
        <p className="px-16 py-8 body-3 text-muted">No account in the accounts slice.</p>
      ) : (
        <>
          <BalanceSection
            accountUUID={accountUUID}
            tool={props.balance}
            asset={asset}
            onAssetChange={setCheckedAsset}
          />
          <StakingSection accountUUID={accountUUID} tool={props.staking} />
          <OperationSection
            key={accountUUID}
            accountUUID={accountUUID}
            tool={props.operation}
            asset={asset}
            countervalue={props.balanceHistory.countervalue}
          />
          <BalanceHistorySection accountUUID={accountUUID} tool={props.balanceHistory} />
          <ReceiveSection accountUUID={accountUUID} tool={props.receive} />
          <ExistenceSection accountUUID={accountUUID} tool={props.existence} />
          <GateSection accountUUID={accountUUID} tool={props.gate} asset={asset} />
        </>
      )}
    </div>
  );
}

export default Account;
