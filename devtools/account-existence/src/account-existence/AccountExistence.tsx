import React from "react";
import { AccountTitle, ExistenceView, Section } from "@devtools/account-bricks";
import type { AccountExistenceToolProps } from "../types";

function AccountExistence({ accounts, onRead, onReadAll }: AccountExistenceToolProps) {
  const count = `${accounts.length} ${accounts.length === 1 ? "account" : "accounts"}`;
  return (
    <section className="flex flex-col h-full overflow-y-auto select-text body-3 font-mono">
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
            read={account}
            onRead={() => onRead(account.accountUUID)}
          >
            <ExistenceView used={account.used} />
          </Section>
        ))
      )}
    </section>
  );
}

export default AccountExistence;
