import type { AgentIntentEnvironment, App18Identity } from "@domain/entity-agent-intent-identity";
import { AgentAccountAccessIncompleteError, App16ContextError } from "../errors";
import type { App16AccountAccess, LedgerSyncContext } from "../agents/agentAccess";
import { APP_16_AGENT_PERMISSIONS } from "./constants";
import { encodeDeviceMemberName, isSameMemberName } from "./memberName";
import { sameId } from "./storedIdentity";
import type { AgentDeviceSession } from "../ports/agentTrustchain";
import type { AgentKey } from "./app18AgentAccess";

const APP_16_APPLICATION_PATH = /^m\/0'\/16'\/\d+'$/;
const APP_16_PREFIX = "m/0'/16'/";

export type GrantApp16AccessInput = {
  readonly ledgerSync: LedgerSyncContext;
  /** The trustchain and environment of the App-18 session the agent joined. */
  readonly app18: { readonly rootId: string; readonly environment: AgentIntentEnvironment };
  readonly agent: AgentKey;
  /** The App-18 identity whose credentials read the Ledger Sync streams after the grant. */
  readonly identity: App18Identity;
};

export type App16Grant = {
  readonly access: App16AccountAccess;
  /** Whether Ledger Sync lists the agent under this name: a member it already held keeps its own. */
  readonly holdsName: boolean;
};

/**
 * Adds the agent to the latest Ledger Sync stream through the App-18 session, which shares the
 * backend and the device login. Idempotent: the SDK skips a member already in the stream.
 */
export async function grantApp16Access(
  session: AgentDeviceSession,
  { ledgerSync, app18, agent, identity }: GrantApp16AccessInput,
): Promise<App16Grant> {
  assertLedgerSyncContext(ledgerSync, app18);
  // Names the application only: the SDK resolves its latest stream and reads no key.
  const application = {
    rootId: ledgerSync.rootId,
    applicationPath: ledgerSync.applicationPath,
    walletSyncEncryptionKey: "",
  };
  const name = encodeDeviceMemberName(agent.name);
  await session.sdk.addMemberToApplicationWithDevice(
    session.deviceId,
    application,
    {
      id: agent.publicKey,
      name,
      permissions: APP_16_AGENT_PERMISSIONS,
    },
    session.callbacks,
  );
  // Another member may have rotated Ledger Sync during the prompt: the latest open generation holding
  // the agent is the access, whichever the grant wrote to.
  const streams = await session.sdk.getStreams(application, identity.memberCredentials, {
    pathPrefix: APP_16_PREFIX,
    ignorePermissionsChecks: true,
  });
  const latest = streams
    .filter(({ path }) => APP_16_APPLICATION_PATH.test(path))
    .reduce<(typeof streams)[number] | undefined>(
      (newest, stream) =>
        newest === undefined || generationOf(stream.path) > generationOf(newest.path)
          ? stream
          : newest,
      undefined,
    );
  // As wallet-cli checks it: a member with another mask gets no access the agent accepts.
  const member = latest?.members.find(
    ({ id, permissions }) =>
      sameId(id, agent.publicKey) && permissions >>> 0 === APP_16_AGENT_PERMISSIONS,
  );
  if (latest === undefined || latest.closed || member === undefined) {
    throw new AgentAccountAccessIncompleteError();
  }
  return {
    access: {
      mode: "direct-app16-key-reader",
      environment: ledgerSync.environment,
      trustchainId: ledgerSync.rootId,
      applicationPath: latest.path,
    },
    holdsName: isSameMemberName(member.name, name),
  };
}

function generationOf(path: string): number {
  return Number.parseInt(path.slice(APP_16_PREFIX.length), 10);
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
