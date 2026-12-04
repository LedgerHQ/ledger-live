import type { AccountStakingToolAccount, AccountStakingToolProps } from "../types";

function AccountStaking({ accounts, onRead, onReadAll }: AccountStakingToolProps) {
  return (
    <div className="flex flex-col h-full overflow-hidden select-text">
      <div className="px-16 py-8 border-b border-base flex items-center justify-between flex-shrink-0">
        <span className="body-3 text-muted">
          {accounts.length} {accounts.length === 1 ? "account" : "accounts"}
        </span>
        <button type="button" onClick={onReadAll} className="body-3-semi-bold text-base">
          Read all
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {accounts.length === 0 ? (
          <div className="px-16 py-10 body-3 text-muted">No account in the accounts slice.</div>
        ) : null}
        {accounts.map(account => (
          <AccountRow key={account.accountUUID} account={account} onRead={onRead} />
        ))}
      </div>
    </div>
  );
}

function readLabel({ reading, sourceId, readAt }: AccountStakingToolAccount): string {
  if (reading) return "reading…";
  if (readAt === undefined) return "never read";
  return `${sourceId ?? "?"} · ${new Date(readAt).toLocaleTimeString()}`;
}

function AccountRow({
  account,
  onRead,
}: Readonly<{
  account: AccountStakingToolAccount;
  onRead: AccountStakingToolProps["onRead"];
}>) {
  const { accountUUID, descriptor, reading, error, summary, positions, redelegations } = account;
  return (
    <div className="px-16 py-10 border-b border-base flex flex-col gap-6">
      <div className="flex items-center gap-12">
        <details className="flex-1 min-w-0 body-3-semi-bold text-base font-mono break-all">
          <summary className="cursor-pointer">{accountUUID}</summary>
          {descriptor ? (
            <pre className="body-3 font-mono text-muted whitespace-pre-wrap break-all">
              {descriptor}
            </pre>
          ) : null}
        </details>
        <span className="body-3 text-muted">{readLabel(account)}</span>
        <button
          type="button"
          disabled={reading}
          onClick={() => onRead(accountUUID)}
          className="body-3-semi-bold text-base"
        >
          Read
        </button>
      </div>
      {error ? <div className="body-3 text-error">{error}</div> : null}
      {summary ? (
        <div className="flex flex-wrap gap-12 body-3 font-mono text-muted">
          <span>delegated {summary.delegated}</span>
          <span>activating {summary.activating}</span>
          <span>unbonding {summary.unbonding}</span>
          <span>withdrawable {summary.withdrawable}</span>
          <span>inactive {summary.inactive}</span>
          <span>rewards {summary.pendingRewards}</span>
        </div>
      ) : null}
      {positions !== undefined && positions.length === 0 ? (
        <div className="body-3 text-muted">No staking positions.</div>
      ) : null}
      {positions?.map(position => (
        <div key={position.id} className="flex flex-wrap gap-12 body-3 font-mono">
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
      {redelegations?.map((redelegation, index) => (
        <div
          key={`${redelegation.validatorSrcAddress}-${redelegation.validatorDstAddress}-${index}`}
          className="flex flex-wrap gap-12 body-3 font-mono text-muted"
        >
          <span>redelegating</span>
          <span>
            {redelegation.validatorSrcAddress} → {redelegation.validatorDstAddress}
          </span>
          <span>{redelegation.amount}</span>
          <span>until {redelegation.completionDate}</span>
        </div>
      ))}
    </div>
  );
}

export default AccountStaking;
