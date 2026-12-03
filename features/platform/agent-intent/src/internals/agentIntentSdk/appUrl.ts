// Copied from @ledgerhq/agent-intent-sdk 74cde86 (src/appUrl.ts); replace with the SDK once the wallet depends on it.
import { AgentIntentSdkError } from "./bytes";

export const AGENT_INTENT_LEDGER_WALLET_URL = "ledgerwallet://agent-intent/";

export function parseAgentIntentAppUrl(appUrl: string): URL {
  const url = parseUrl(appUrl);
  if (url && !url.username && !url.password && isAppUrl(url)) return url;
  // The URL isn't repeated: it may hold credentials, even when it doesn't parse.
  throw new AgentIntentSdkError(
    `The Agent Intent app URL must be an http(s) URL without credentials, or ${AGENT_INTENT_LEDGER_WALLET_URL}.`,
  );
}

export function isLedgerWalletUrl(url: URL): boolean {
  return (
    url.href === AGENT_INTENT_LEDGER_WALLET_URL || `${url.href}/` === AGENT_INTENT_LEDGER_WALLET_URL
  );
}

function isAppUrl(url: URL): boolean {
  return url.protocol === "https:" || url.protocol === "http:" || isLedgerWalletUrl(url);
}

function parseUrl(value: string): URL | undefined {
  try {
    return new URL(value);
  } catch {
    return undefined;
  }
}
