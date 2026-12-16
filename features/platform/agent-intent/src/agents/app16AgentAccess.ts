import type { AgentIntentEnvironment } from "@domain/entity-agent-intent-identity";
import { App16ContextError } from "../errors";
import { encodeAgentMemberName } from "../internals/agentIntentSdk/agentMembers";
import { APP_16_AGENT_PERMISSIONS } from "../internals/constants";
import { sameId } from "../internals/storedIdentity";
import type { AgentDeviceSession } from "../ports/agentTrustchain";
import type { AgentKey } from "./app18AgentAccess";

const APP_16_APPLICATION_PATH = /^m\/0'\/16'\/\d+'$/;

/** The wallet's Ledger Sync trustchain, as its store holds it. */
export type LedgerSyncContext = {
  readonly rootId: string;
  readonly applicationPath: string;
  readonly environment: AgentIntentEnvironment;
};

/** Wire shape of the enrollment completion; the mode name predates the OWNER-based permission. */
export type App16AccountAccess = {
  readonly mode: "direct-app16-key-reader";
  readonly environment: AgentIntentEnvironment;
  readonly trustchainId: string;
  readonly applicationPath: string;
};

export type GrantApp16AccessInput = {
  readonly ledgerSync: LedgerSyncContext;
  /** The trustchain and environment of the App-18 session the agent joined. */
  readonly app18: { readonly rootId: string; readonly environment: AgentIntentEnvironment };
  readonly agent: AgentKey;
};

/**
 * Adds the agent to the latest Ledger Sync stream through the App-18 session, which shares the
 * backend and the device login. Idempotent: the SDK skips a member already in the stream.
 */
export async function grantApp16Access(
  session: AgentDeviceSession,
  { ledgerSync, app18, agent }: GrantApp16AccessInput,
): Promise<App16AccountAccess> {
  assertLedgerSyncContext(ledgerSync, app18);
  const applicationPath = await session.sdk.addMemberToApplicationWithDevice(
    session.deviceId,
    // Names the application only: the SDK resolves its latest stream and reads no key.
    {
      rootId: ledgerSync.rootId,
      applicationPath: ledgerSync.applicationPath,
      walletSyncEncryptionKey: "",
    },
    {
      id: agent.publicKey,
      name: encodeAgentMemberName(agent.name),
      permissions: APP_16_AGENT_PERMISSIONS,
    },
    session.callbacks,
  );
  return {
    mode: "direct-app16-key-reader",
    environment: ledgerSync.environment,
    trustchainId: ledgerSync.rootId,
    applicationPath,
  };
}

export function assertLedgerSyncContext(
  ledgerSync: LedgerSyncContext,
  app18: GrantApp16AccessInput["app18"],
): void {
  if (!APP_16_APPLICATION_PATH.test(ledgerSync.applicationPath)) {
    throw new App16ContextError("The Ledger Sync context is not an App-16 stream");
  }
  if (ledgerSync.environment !== app18.environment) {
    throw new App16ContextError("Ledger Sync and Agent Intent run on different environments");
  }
  if (!sameId(ledgerSync.rootId, app18.rootId)) {
    throw new App16ContextError("Ledger Sync and Agent Intent use different trustchains");
  }
}
