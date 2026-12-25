import { useMemo, useState, type MouseEvent } from "react";
import { CryptoIcon } from "@ledgerhq/crypto-icons";
import { Button, IconButton } from "@ledgerhq/lumen-ui-react";
import { Check, Copy, ExternalLink } from "@ledgerhq/lumen-ui-react/symbols";
import { buildAppJson, parseAccountId, shortenAddress } from "../model/accounts";
import type { LogsToolProps } from "../logs/Logs.types";
import { copyText, downloadText } from "../utils/browser";

const COPIED_FEEDBACK_MS = 1_500;

type AccountsTabProps = Readonly<{
  ids: readonly string[];
  onOpenUrl: LogsToolProps["onOpenUrl"];
}>;

const openInNewTab = (url: string) => {
  window.open(url, "_blank", "noopener,noreferrer");
};

export function AccountsTab({ ids, onOpenUrl = openInNewTab }: AccountsTabProps) {
  const readableAccounts = useMemo(() => ids.flatMap(id => parseAccountId(id) ?? []), [ids]);
  return (
    <div className="flex flex-col gap-8">
      {readableAccounts.length > 0 ? (
        <Button
          size="sm"
          appearance="gray"
          className="self-start"
          onClick={() => downloadText("app.json", buildAppJson(readableAccounts))}
        >
          Export app.json with these accounts
        </Button>
      ) : null}
      {ids.map(id => (
        <AccountRow key={id} id={id} onOpenUrl={onOpenUrl} />
      ))}
    </div>
  );
}

function AccountRow({ id, onOpenUrl }: Readonly<{ id: string; onOpenUrl: (url: string) => void }>) {
  const account = useMemo(() => parseAccountId(id), [id]);
  const { currency, explorerUrl } = account ?? {};

  return (
    <div className="flex items-center gap-12 rounded-lg border border-muted-subtle px-12 py-8">
      {currency ? (
        <CryptoIcon ledgerId={currency.id} ticker={currency.ticker} size={24} />
      ) : (
        <div className="size-24 shrink-0 rounded-full bg-muted" />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <span className="inline-flex items-center gap-4 body-2 text-base">
          {currency?.name ?? account?.currencyId ?? "Unknown"}
          {account ? (
            <>
              <span className="text-muted">·</span>
              <CopyButton label="Copy address / xpub" value={account.xpubOrAddress} />
              <span className="font-mono text-muted">{shortenAddress(account.xpubOrAddress)}</span>
            </>
          ) : null}
          {explorerUrl ? (
            <IconButton
              size="xs"
              appearance="no-background"
              icon={ExternalLink}
              aria-label="Open in block explorer"
              title="Open in block explorer"
              onClick={() => onOpenUrl(explorerUrl)}
            />
          ) : null}
        </span>
        <span className="inline-flex items-center gap-4 font-mono body-4 text-muted">
          <CopyButton label="Copy account id" value={id} />
          <span className="truncate">{id}</span>
        </span>
      </div>
    </div>
  );
}

function CopyButton({ label, value }: Readonly<{ label: string; value: string }>) {
  const [isCopied, setIsCopied] = useState(false);
  const onCopy = async (event: MouseEvent<HTMLButtonElement>) => {
    if (!(await copyText(value, event.currentTarget))) return;
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), COPIED_FEEDBACK_MS);
  };
  return (
    <IconButton
      size="xs"
      appearance="no-background"
      icon={isCopied ? Check : Copy}
      aria-label={label}
      title={isCopied ? "Copied!" : label}
      onClick={onCopy}
    />
  );
}
