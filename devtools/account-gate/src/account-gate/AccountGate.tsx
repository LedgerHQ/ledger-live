import { useState, type FormEvent } from "react";
import { AccountTitle, GateView, gateRead, Section } from "@devtools/account-bricks";
import type { AccountGateToolProps } from "../types";

function AssetInput({ onReadAsset }: Readonly<{ onReadAsset: (assetId: string) => void }>) {
  const [assetId, setAssetId] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = assetId.trim();
    if (trimmed) onReadAsset(trimmed);
  };
  return (
    <form onSubmit={submit} className="flex items-center gap-8">
      <input
        aria-label="Asset id"
        value={assetId}
        onChange={event => setAssetId(event.target.value)}
        placeholder="asset id, e.g. ethereum/erc20/usd__coin"
        className="w-256 min-w-0 font-mono bg-transparent border border-base rounded-xs px-8 py-4"
      />
      <button type="submit" className="body-3-semi-bold text-base">
        Read asset
      </button>
    </form>
  );
}

function AccountGate({ accounts, onRead, onReadAll, onReadAsset }: AccountGateToolProps) {
  const count = `${accounts.length} ${accounts.length === 1 ? "account" : "accounts"}`;
  return (
    <div className="flex flex-col h-full overflow-y-auto select-text body-3 font-mono">
      <header className="sticky top-0 bg-canvas px-16 py-8 flex gap-16 items-center">
        <span className="text-muted">{count}</span>
        <button type="button" onClick={onReadAll} className="body-3-semi-bold text-base">
          Read all
        </button>
      </header>
      {accounts.length === 0 ? (
        <p className="px-16 text-muted">No account in the accounts slice.</p>
      ) : (
        accounts.map(account => (
          <Section
            key={account.accountUUID}
            title={
              <AccountTitle accountUUID={account.accountUUID} descriptor={account.descriptor} />
            }
            read={gateRead(account)}
            onRead={() => onRead(account.accountUUID)}
            controls={
              <AssetInput onReadAsset={assetId => onReadAsset(account.accountUUID, assetId)} />
            }
          >
            <GateView {...account} />
          </Section>
        ))
      )}
    </div>
  );
}

export default AccountGate;
