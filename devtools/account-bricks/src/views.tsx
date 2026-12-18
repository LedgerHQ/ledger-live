import React, { useState } from "react";
import type {
  AccountBalanceHistoryToolSeries,
  AccountBalanceToolRow,
  AccountExistenceToolAccount,
  AccountGateToolAccount,
  AccountOperationToolWindow,
  AccountReceiveToolAccount,
  AccountStakingToolAccount,
} from "./types";
import type { ReadState } from "./Section";

const mono = "flex flex-wrap gap-12 font-mono";

/** With `onAssetChange`, a checkbox left of each asset: checking one unchecks the others. */
export function BalanceView({
  rows,
  asset,
  onAssetChange,
}: Readonly<{
  rows: readonly AccountBalanceToolRow[];
  asset?: string;
  onAssetChange?: (asset: string | undefined) => void;
}>) {
  const pickable = onAssetChange !== undefined && rows.length > 1;
  return rows.map(row => (
    <div key={row.assetId} className={mono}>
      {pickable ? (
        <input
          type="checkbox"
          aria-label={`Use ${row.assetId} in the operation and gate reads`}
          checked={asset === row.assetId}
          onChange={e => onAssetChange(e.target.checked ? row.assetId : undefined)}
        />
      ) : null}
      <span className={`flex-1 min-w-0 break-all ${row.empty ? "text-muted" : "text-base"}`}>
        {row.assetId}
      </span>
      {row.spendableBalance === undefined ? null : (
        <span className="text-muted">spendable {row.spendableBalance}</span>
      )}
      <span className={row.empty ? "text-muted" : "body-3-semi-bold text-success"}>
        {row.balance}
      </span>
    </div>
  ));
}

export function StakingView({
  summary,
  positions,
  redelegations,
}: Readonly<Pick<AccountStakingToolAccount, "summary" | "positions" | "redelegations">>) {
  return (
    <>
      {summary ? (
        <div className={`${mono} text-muted`}>
          <span>delegated {summary.delegated}</span>
          <span>activating {summary.activating}</span>
          <span>unbonding {summary.unbonding}</span>
          <span>withdrawable {summary.withdrawable}</span>
          <span>inactive {summary.inactive}</span>
          <span>rewards {summary.pendingRewards}</span>
        </div>
      ) : null}
      {positions?.length === 0 ? <div className="text-muted">No staking positions.</div> : null}
      {positions?.map(position => (
        <div key={position.id} className={mono}>
          <span className="body-3-semi-bold text-base">{position.state}</span>
          <span className="flex-1 min-w-0 break-all text-base">
            {position.validator ?? position.id}
          </span>
          <span className="body-3-semi-bold text-success">{position.amount}</span>
          {position.pendingRewards ? (
            <span className="text-muted">rewards {position.pendingRewards}</span>
          ) : null}
          {position.actions.length > 0 ? (
            <span className="text-muted">[{position.actions.join(", ")}]</span>
          ) : null}
          {position.completionDate ? (
            <span className="text-muted">unlocks {position.completionDate}</span>
          ) : null}
        </div>
      ))}
      {redelegations?.map(r => (
        <div
          key={`${r.validatorSrcAddress}-${r.validatorDstAddress}-${r.completionDate}`}
          className={`${mono} text-muted`}
        >
          <span>redelegating</span>
          <span>
            {r.validatorSrcAddress} → {r.validatorDstAddress}
          </span>
          <span>{r.amount}</span>
          <span>until {r.completionDate}</span>
        </div>
      ))}
    </>
  );
}

const latestOf = (windows: readonly AccountOperationToolWindow[]) =>
  windows.reduce<AccountOperationToolWindow | undefined>(
    (best, w) => ((w.readAt ?? 0) > (best?.readAt ?? 0) ? w : best),
    undefined,
  );

/** The state of the section reading operations: the last read window, any window reading or failed. */
export function operationRead(windows: readonly AccountOperationToolWindow[]): ReadState {
  return {
    ...latestOf(windows),
    reading: windows.some(w => w.reading),
    error: windows.find(w => w.error)?.error,
  };
}

/** The asset checked in balance is not part of the window's name. */
const withoutFilter = (label: string) =>
  label
    .split(" · ")
    .filter(part => !part.startsWith("filter "))
    .join(" · ") || "default";

type WindowsProps = Readonly<{
  windows: readonly AccountOperationToolWindow[];
  onRead: (queryKey: string) => void;
  onReadMore: (queryKey: string) => void;
}>;

function OperationWindow({
  window: w,
  expanded,
  onRead,
  onReadMore,
}: Omit<WindowsProps, "windows"> & { window: AccountOperationToolWindow; expanded: boolean }) {
  const [open, setOpen] = useState(expanded);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-12 text-muted">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex-1 flex items-center gap-8 text-left font-mono"
        >
          <span>{open ? "▾" : "▸"}</span>
          <span>{withoutFilter(w.label)}</span>
        </button>
        <span>
          {w.rows?.length ?? 0} · {w.sourceId ?? "?"}
        </span>
        <button
          type="button"
          disabled={w.reading}
          onClick={() => onRead(w.queryKey)}
          className="body-3-semi-bold text-base"
        >
          Read
        </button>
      </div>
      {open ? (
        <div className="flex flex-col gap-4 pl-16">
          {w.error && !w.reading ? <div className="text-error">{w.error}</div> : null}
          {w.rows?.map(row => (
            <div key={row.id} className={`${mono} ${row.child ? "pl-16" : ""}`} title={row.hash}>
              <span className="text-muted">{row.date}</span>
              <span className="text-base">{row.type}</span>
              <span className="flex-1 min-w-0 break-all text-muted">{row.assetId}</span>
              {row.pending ? <span className="text-warning">pending</span> : null}
              {row.failed ? <span className="text-error">failed</span> : null}
              <span className={row.failed ? "text-muted" : "body-3-semi-bold text-base"}>
                {row.value}
              </span>
              {row.countervalues?.length ? (
                <span className="body-3-semi-bold text-success">
                  {row.countervalues.join(" · ")}
                </span>
              ) : null}
            </div>
          ))}
          {w.hasMore ? (
            <button
              type="button"
              disabled={w.reading}
              onClick={() => onReadMore(w.queryKey)}
              className="self-start body-3-semi-bold text-base"
            >
              Read more
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** One collapsible window per query read; collapsed on mount, the window a read answers opens. */
export function OperationView({ windows, onRead, onReadMore }: WindowsProps) {
  const latest = latestOf(windows);
  const [seenReadAt, setSeenReadAt] = useState(latest?.readAt);
  const [expanded, setExpanded] = useState<string>();
  if (latest?.readAt !== seenReadAt) {
    setSeenReadAt(latest?.readAt);
    setExpanded(latest?.queryKey);
  }
  return windows
    .filter(w => w.readAt !== undefined)
    .map(w => (
      <OperationWindow
        key={`${w.queryKey}-${w.queryKey === expanded ? seenReadAt : ""}`}
        window={w}
        expanded={w.queryKey === expanded}
        onRead={onRead}
        onReadMore={onReadMore}
      />
    ));
}

const WIDTH = 160;
const HEIGHT = 24;

function sparklinePoints(values: readonly number[]): string {
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const step = values.length > 1 ? WIDTH / (values.length - 1) : 0;
  return values
    .map((value, index) => `${index * step},${HEIGHT - ((value - min) / span) * HEIGHT}`)
    .join(" ");
}

export function BalanceHistoryView({
  series,
}: Readonly<{ series: readonly AccountBalanceHistoryToolSeries[] }>) {
  return series.map(row => {
    const drawn = row.countervalues ?? row.values;
    return (
      <div key={row.assetId} className={`${mono} items-center`}>
        <span className="flex-1 min-w-0 break-all text-muted">{row.assetId}</span>
        {drawn.length > 1 ? (
          <svg width={WIDTH} height={HEIGHT} className="text-base flex-shrink-0">
            <title>{`${row.assetId} over the range`}</title>
            <polyline
              points={sparklinePoints(drawn)}
              fill="none"
              stroke="currentColor"
              strokeWidth={1}
            />
          </svg>
        ) : null}
        <span className="text-muted">{row.pointCount} pts</span>
        <span className="body-3-semi-bold text-base">{row.lastBalance ?? "no point"}</span>
        {row.lastCountervalue ? (
          <span className="body-3-semi-bold text-success">{row.lastCountervalue}</span>
        ) : null}
      </div>
    );
  });
}

export function ReceiveView({
  receive,
  shielded,
}: Readonly<Pick<AccountReceiveToolAccount, "receive" | "shielded">>) {
  return [
    { label: "receive", value: receive },
    { label: "shielded", value: shielded },
  ].map(({ label, value }) =>
    value ? (
      <div key={label} className="flex flex-col gap-2 font-mono">
        <div className="flex gap-12">
          <span className="text-muted">{label}</span>
          <span className="flex-1 min-w-0 break-all body-3-semi-bold text-success">
            {value.address}
          </span>
        </div>
        <span className="text-muted break-all">
          {value.verification ?? "no device verification"}
        </span>
      </div>
    ) : null,
  );
}

export function ExistenceView({ used }: Readonly<Pick<AccountExistenceToolAccount, "used">>) {
  const label = used ? "yes" : "no";
  return <div className="font-mono text-base">used: {used === undefined ? "?" : label}</div>;
}

/** The gate counts as read once the account or one of its assets was: an asset can be read alone. */
export function gateRead(account: AccountGateToolAccount): ReadState {
  const readAt = account.readAt ?? account.assets.find(asset => asset.readAt !== undefined)?.readAt;
  const assetError =
    readAt === undefined ? account.assets.find(asset => asset.error)?.error : undefined;
  return { ...account, readAt, error: account.error ?? assetError };
}

export function GateView({
  gate,
  sendGate,
  assets,
}: Readonly<Pick<AccountGateToolAccount, "gate" | "sendGate" | "assets">>) {
  return (
    <>
      <div className={`${mono} text-base`}>
        <span>gate: {gate}</span>
        {sendGate ? <span className="text-muted">send: {sendGate}</span> : null}
      </div>
      {assets.map(asset => (
        <div key={asset.assetId} className={`${mono} text-muted`}>
          <span className="flex-1 min-w-0 break-all">{asset.assetId}</span>
          <span>{asset.gate}</span>
          {asset.receiveGate ? <span>receive: {asset.receiveGate}</span> : null}
          {asset.error && !asset.reading ? <span className="text-error">{asset.error}</span> : null}
        </div>
      ))}
    </>
  );
}
