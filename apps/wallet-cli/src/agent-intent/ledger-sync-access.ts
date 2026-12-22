import type { MemberCredentials } from "@ledgerhq/ledger-key-ring-protocol/types";
import type { AgentIntentProfileMeta } from "../session/session-store";
import { createAgentLedgerSyncSdk } from "../key-ring/lkrp-sdk";
import { markAbandonedRequest } from "../shared/abandoned-requests";

type AccountAccess = NonNullable<AgentIntentProfileMeta["accountAccess"]>;

/** How Ledger Sync reports a member that was removed from its group. */
export function isTrustchainEjected(e: unknown): boolean {
  return (e as { name?: string })?.name === "TrustchainEjected";
}

export type LedgerSyncAccessCheck = "present" | "removed" | "unchecked";

// Ledger Sync's POST has no timeout of its own, and the human is waiting for the result.
const CHECK_TIMEOUT_MS = 10_000;

/**
 * Whether the agent key still restores its Ledger Sync (App-16) access. Recovery doesn't touch
 * App-16, and removing an agent takes that access away first, so a recovered agent may have lost it.
 * Never throws: a failure other than the removal, no answer in time, or a Ctrl-C or kill meanwhile is
 * "unchecked", so the caller can still report what was already saved.
 */
export async function checkLedgerSyncAccess(
  accountAccess: AccountAccess,
  credentials: MemberCredentials,
  { timeoutMs = CHECK_TIMEOUT_MS, createSdk = createAgentLedgerSyncSdk } = {},
): Promise<LedgerSyncAccessCheck> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let onSignal: (() => void) | undefined;
  const givenUp = new Promise<"unchecked">(resolve => {
    const giveUp = () => {
      markAbandonedRequest();
      resolve("unchecked");
    };
    timer = setTimeout(giveUp, timeoutMs);
    onSignal = giveUp;
    process.once("SIGINT", giveUp);
    process.once("SIGTERM", giveUp);
  });
  const check = Promise.resolve()
    .then(() =>
      createSdk(accountAccess.environment).restoreTrustchain(
        {
          rootId: accountAccess.trustchainId,
          applicationPath: accountAccess.applicationPath,
          walletSyncEncryptionKey: "",
        },
        credentials,
      ),
    )
    .then(
      (): LedgerSyncAccessCheck => "present",
      (e: unknown): LedgerSyncAccessCheck => (isTrustchainEjected(e) ? "removed" : "unchecked"),
    );
  try {
    return await Promise.race([check, givenUp]);
  } finally {
    clearTimeout(timer);
    if (onSignal) {
      process.off("SIGINT", onSignal);
      process.off("SIGTERM", onSignal);
    }
  }
}
