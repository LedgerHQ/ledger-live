import type { AgentIntentEnvironment } from "@domain/entity-agent-intent-identity";
import type { Trustchain } from "@ledgerhq/ledger-key-ring-protocol/types";

/** The part of an app config session that picks the Ledger Key Ring backends. */
export type LedgerKeyRingSession = {
  readonly selections: Readonly<Record<string, string>>;
  readonly default: string;
};

/**
 * The environment the App-18 identity of this session is stored under, from the `ledgerKeyRing`
 * switch. Dev values exist only on staging builds.
 */
export function agentIntentEnvironmentOfSession(
  session: LedgerKeyRingSession,
): AgentIntentEnvironment {
  const selection = session.selections.ledgerKeyRing ?? session.default;
  return selection === "prod" ? "production" : "staging";
}

function withoutTrailingSlash(url: string): string {
  let end = url.length;
  while (end > 0 && url[end - 1] === "/") end--;
  return url.slice(0, end);
}

/**
 * The Ledger Sync root the App-18 identity must share, or undefined when Ledger Sync runs on
 * another backend: the same seed has the same root only within one trustchain backend.
 */
export function ledgerSyncRootIdFor({
  trustchainApiBaseUrl,
  ledgerSync,
}: {
  readonly trustchainApiBaseUrl: string;
  readonly ledgerSync: {
    readonly apiBaseUrl: string;
    readonly trustchain: Pick<Trustchain, "rootId"> | null | undefined;
  };
}): string | undefined {
  const sameBackend =
    withoutTrailingSlash(ledgerSync.apiBaseUrl) === withoutTrailingSlash(trustchainApiBaseUrl);
  return sameBackend ? ledgerSync.trustchain?.rootId : undefined;
}
