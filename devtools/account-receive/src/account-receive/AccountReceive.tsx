import React from "react";
import { AccountTitle, ReceiveView, Section } from "@devtools/account-bricks";
import type { AccountReceiveToolProps } from "../types";

function AccountReceive({ accounts, onRead, onReadAll }: AccountReceiveToolProps) {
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
          <Section
            key={account.accountUUID}
            title={
              <AccountTitle accountUUID={account.accountUUID} descriptor={account.descriptor} />
            }
            read={account}
            onRead={() => onRead(account.accountUUID)}
          >
            <ReceiveView receive={account.receive} shielded={account.shielded} />
          </Section>
        ))}
      </div>
    </div>
  );
}

export default AccountReceive;
