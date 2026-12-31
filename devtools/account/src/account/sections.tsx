import React, { useState } from "react";
import {
  BalanceHistoryView,
  BalanceView,
  ExistenceView,
  GateView,
  gateRead,
  NONE,
  OperationView,
  operationRead,
  ReceiveView,
  Section,
  StakingView,
} from "@devtools/account-bricks";
import type { AccountToolProps } from "../types";

type Props<K extends keyof AccountToolProps> = Readonly<{
  accountUUID: string;
  tool: AccountToolProps[K];
}>;

const accountOf = <A extends { accountUUID: string }>(
  { accounts }: { accounts: readonly A[] },
  accountUUID: string,
) => accounts.find(a => a.accountUUID === accountUUID);

export function BalanceSection({
  accountUUID,
  tool,
  asset,
  onAssetChange,
}: Props<"balance"> & {
  asset: string | undefined;
  onAssetChange: (asset: string | undefined) => void;
}) {
  const account = accountOf(tool, accountUUID);
  return (
    <Section title="balance" read={account ?? NONE} onRead={() => tool.onRead(accountUUID)}>
      {account?.rows ? (
        <BalanceView rows={account.rows} asset={asset} onAssetChange={onAssetChange} />
      ) : null}
    </Section>
  );
}

export function StakingSection({ accountUUID, tool }: Props<"staking">) {
  const account = accountOf(tool, accountUUID);
  return (
    <Section title="staking" read={account ?? NONE} onRead={() => tool.onRead(accountUUID)}>
      <StakingView {...account} />
    </Section>
  );
}

type OperationQuery = Parameters<AccountToolProps["operation"]["onReadAccount"]>[1];

function queryOf(
  limit: string,
  filterAsset: string | undefined,
  countervalue: boolean,
): OperationQuery {
  const count = Number.parseInt(limit, 10);
  return {
    ...(count > 0 ? { limit: count } : {}),
    ...(filterAsset ? { filterAsset } : {}),
    ...(countervalue ? { countervalue } : {}),
  };
}

export function OperationSection({
  accountUUID,
  tool,
  asset,
  countervalue,
}: Props<"operation"> & { asset: string | undefined; countervalue: boolean }) {
  const [limit, setLimit] = useState("20");
  const windows = accountOf(tool, accountUUID)?.windows ?? [];
  return (
    <Section
      title="operation"
      read={operationRead(windows)}
      onRead={() => tool.onReadAccount(accountUUID, queryOf(limit, asset, countervalue))}
      keepMounted
      controls={
        <input
          aria-label="Limit"
          type="number"
          min={1}
          placeholder="limit"
          value={limit}
          onChange={e => setLimit(e.target.value)}
          className="w-64 font-mono"
        />
      }
    >
      <OperationView
        windows={windows}
        onRead={queryKey => tool.onRead(accountUUID, queryKey)}
        onReadMore={queryKey => tool.onReadMore(accountUUID, queryKey)}
      />
    </Section>
  );
}

export function BalanceHistorySection({ accountUUID, tool }: Props<"balanceHistory">) {
  const account = accountOf(tool, accountUUID);
  return (
    <Section
      title="balance history"
      read={account ?? NONE}
      onRead={() => tool.onRead(accountUUID)}
      controls={
        <select
          aria-label="Range"
          value={tool.range}
          onChange={e => tool.onRangeChange(e.target.value)}
          className="text-base"
        >
          {tool.ranges.map(range => (
            <option key={range} value={range}>
              {range}
            </option>
          ))}
        </select>
      }
    >
      {account?.series ? <BalanceHistoryView series={account.series} /> : null}
    </Section>
  );
}

export function ReceiveSection({ accountUUID, tool }: Props<"receive">) {
  const account = accountOf(tool, accountUUID);
  return (
    <Section title="receive" read={account ?? NONE} onRead={() => tool.onRead(accountUUID)}>
      <ReceiveView {...account} />
    </Section>
  );
}

export function ExistenceSection({ accountUUID, tool }: Props<"existence">) {
  const account = accountOf(tool, accountUUID);
  return (
    <Section title="existence" read={account ?? NONE} onRead={() => tool.onRead(accountUUID)}>
      <ExistenceView used={account?.used} />
    </Section>
  );
}

export function GateSection({ accountUUID, tool, asset }: Props<"gate"> & { asset?: string }) {
  const account = accountOf(tool, accountUUID);
  return (
    <Section
      title="gate"
      read={account ? gateRead(account) : NONE}
      onRead={() => tool.onRead(accountUUID)}
      controls={
        <button
          type="button"
          disabled={asset === undefined}
          title="Pick an asset in balance"
          onClick={() => asset && tool.onReadAsset(accountUUID, asset)}
          className="body-3-semi-bold text-base"
        >
          Read asset
        </button>
      }
    >
      {account ? <GateView {...account} /> : null}
    </Section>
  );
}
