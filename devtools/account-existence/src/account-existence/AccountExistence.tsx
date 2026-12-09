import type { AccountExistenceToolAccount, AccountExistenceToolProps } from "../types";

const lastRead = ({ reading, sourceId, readAt }: AccountExistenceToolAccount): string => {
  if (reading) return "reading…";
  if (readAt === undefined) return "never read";
  return `${sourceId ?? "?"} · ${new Date(readAt).toLocaleTimeString()}`;
};

const usedLabel = (used: boolean | undefined) => {
  if (used === undefined) return "";
  return used ? "yes" : "no";
};

const cell = "px-8 py-6 align-top";

function AccountLine({
  account,
  onRead,
}: Readonly<{
  account: AccountExistenceToolAccount;
  onRead: AccountExistenceToolProps["onRead"];
}>) {
  return (
    <tr className="border-t border-base">
      <td className={`${cell} break-all`}>
        <details>
          <summary className="cursor-pointer">{account.accountUUID}</summary>
          {account.descriptor ? (
            <pre className="body-3 font-mono text-muted whitespace-pre-wrap break-all">
              {account.descriptor}
            </pre>
          ) : null}
        </details>
      </td>
      <td className={cell}>{usedLabel(account.used)}</td>
      <td className={cell}>
        {account.error && !account.reading ? (
          <span className="text-error">{account.error}</span>
        ) : (
          lastRead(account)
        )}
      </td>
      <td className={cell}>
        <button
          type="button"
          disabled={account.reading}
          onClick={() => onRead(account.accountUUID)}
          className="body-3-semi-bold text-base"
        >
          Read
        </button>
      </td>
    </tr>
  );
}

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
        <table className="w-full">
          <thead className="text-muted text-left">
            <tr>
              <th className={cell}>account</th>
              <th className={cell}>used</th>
              <th className={cell}>last read</th>
              <th className={cell}>actions</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map(account => (
              <AccountLine key={account.accountUUID} account={account} onRead={onRead} />
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default AccountExistence;
