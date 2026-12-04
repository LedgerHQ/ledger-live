import type { App18Identity } from "@domain/entity-agent-intent-identity";
import type { Trustchain, TrustchainMember } from "@ledgerhq/ledger-key-ring-protocol/types";
import {
  AgentLegacyAccessError,
  AgentRecoveryTrustchainMismatchError,
  AgentStreamMismatchError,
  AgentStreamNotListedError,
  AgentStreamStillOpenError,
  App18StreamMissingError,
} from "../errors";
import { encodeAgentMemberName, isAgentMember } from "../internals/agentIntentSdk/agentMembers";
import {
  findOpenAgentSubtreeStream,
  nextAgentSubtreePath,
} from "../internals/agentIntentSdk/agentStreams";
import { APP_18_AGENT_PERMISSIONS } from "../internals/constants";
import { findOwnMember } from "../internals/ownMember";
import { assertStoredFor, sameId } from "../internals/storedIdentity";
import type { AgentDeviceSession } from "../ports/agentTrustchain";
import type { IdentityStorePort } from "../ports/identityStore";
import type { TrustchainStreamView } from "../ports/trustchain";

// The first Ledger Sync app version that signs App-18 agent streams.
export const AGENT_LEDGER_SYNC_MIN_VERSION = "1.3.0";

export type AgentAccessDependencies = {
  readonly store: IdentityStorePort;
  readonly session: AgentDeviceSession;
};

export type AgentKey = { readonly publicKey: string; readonly name: string };

export type AddAgentInput = {
  readonly identity: App18Identity;
  readonly agent: AgentKey;
  /** A recovery request's `previousTrustchainId`: the agent refuses any other trustchain. */
  readonly expectedTrustchainId?: string;
};

export type App18AgentAccess = { readonly trustchainId: string; readonly streamPath: string };

/** Idempotent: an agent already holding its open stream needs no device step. */
export async function addAgentToApp18(
  { store, session }: AgentAccessDependencies,
  { identity, agent, expectedTrustchainId }: AddAgentInput,
): Promise<App18AgentAccess> {
  const { memberCredentials } = identity;
  if (expectedTrustchainId !== undefined && identity.trustchain.rootId !== expectedTrustchainId) {
    throw new AgentRecoveryTrustchainMismatchError();
  }
  await assertStoredFor(store, memberCredentials);

  const { sdk, deviceId, callbacks } = session;
  const trustchain = await sdk.restoreTrustchain(identity.trustchain, memberCredentials);
  const currentMember = await findOwnMember(sdk, trustchain, memberCredentials);
  const streams = await listAgentStreams(session, trustchain, identity);
  let stream = findOpenAgentSubtreeStream(trustchain.applicationPath, streams, agent.publicKey);

  if (stream === undefined) {
    await assertNotInSharedStream(sdk, trustchain, identity, agent.publicKey);
    const path = nextAgentSubtreePath(trustchain.applicationPath, agent.publicKey, streams);
    const member: TrustchainMember = {
      id: agent.publicKey,
      name: encodeAgentMemberName(agent.name),
      permissions: APP_18_AGENT_PERMISSIONS,
    };
    await sdk.createStreamWithDevice(deviceId, trustchain, path, member, callbacks);
    stream = findOpenAgentSubtreeStream(
      trustchain.applicationPath,
      await listAgentStreams(session, trustchain, identity),
      agent.publicKey,
    );
    if (stream === undefined) throw new AgentStreamNotListedError(path);
  }

  assertAgentStream(stream, agent.publicKey, currentMember);
  await saveRestoredTrustchain(store, identity, trustchain);
  return { trustchainId: identity.trustchain.rootId, streamPath: stream.path };
}

/** Whether the backend lists an open stream for the agent: what a device step may have committed. */
export async function hasOpenAgentStream(
  { sdk }: Pick<AgentDeviceSession, "sdk">,
  {
    identity,
    agentPublicKey,
  }: { readonly identity: App18Identity; readonly agentPublicKey: string },
): Promise<boolean> {
  const trustchain = await sdk.restoreTrustchain(identity.trustchain, identity.memberCredentials);
  const streams = await listAgentStreams({ sdk }, trustchain, identity);
  return openStreamsHolding(streams, agentPublicKey).length > 0;
}

export type RemoveAgentInput = {
  readonly identity: App18Identity;
  readonly agentPublicKey: string;
  /** Runs once the removal is known to be possible, before any stream is closed. */
  readonly beforeClosing?: () => Promise<void>;
};

/** Closes every open stream holding the agent; none open means nothing to sign. */
export async function removeAgentFromApp18(
  { store, session }: AgentAccessDependencies,
  { identity, agentPublicKey, beforeClosing }: RemoveAgentInput,
): Promise<{ readonly closedPaths: readonly string[] }> {
  await assertStoredFor(store, identity.memberCredentials);
  const { sdk, deviceId, callbacks } = session;
  const trustchain = await sdk.restoreTrustchain(identity.trustchain, identity.memberCredentials);
  await assertNotInSharedStream(sdk, trustchain, identity, agentPublicKey);
  const targets = openStreamsHolding(
    await listAgentStreams(session, trustchain, identity),
    agentPublicKey,
  );
  // Closing a stream another member shares would take its access too.
  for (const target of targets) {
    const sharedWithOthers = target.members.some(
      ({ id }) => !sameId(id, agentPublicKey) && !sameId(id, identity.memberCredentials.pubkey),
    );
    if (sharedWithOthers) throw new AgentStreamMismatchError(target.path);
  }

  await beforeClosing?.();
  // One device prompt at a time.
  await targets.reduce<Promise<unknown>>(
    (previous, target) =>
      previous.then(() => sdk.closeStreamWithDevice(deviceId, trustchain, target.path, callbacks)),
    Promise.resolve(),
  );
  if (targets.length > 0) {
    const stillOpen = openStreamsHolding(
      await listAgentStreams(session, trustchain, identity),
      agentPublicKey,
    );
    if (stillOpen[0] !== undefined) throw new AgentStreamStillOpenError(stillOpen[0].path);
  }
  await saveRestoredTrustchain(store, identity, trustchain);
  return { closedPaths: targets.map(({ path }) => path) };
}

/** The wallet does not migrate agents the web app left in the shared App-18 stream. */
async function assertNotInSharedStream(
  sdk: AgentDeviceSession["sdk"],
  trustchain: Trustchain,
  identity: App18Identity,
  agentPublicKey: string,
): Promise<void> {
  const application = await sdk.getApplicationStream(trustchain, identity.memberCredentials, {
    ignorePermissionsChecks: true,
  });
  if (application === undefined) throw new App18StreamMissingError();
  const holdsAgentDirectly = application.members.some(({ id }) => sameId(id, agentPublicKey));
  if (!application.closed && holdsAgentDirectly) throw new AgentLegacyAccessError();
}

function listAgentStreams(
  { sdk }: Pick<AgentDeviceSession, "sdk">,
  trustchain: Trustchain,
  identity: App18Identity,
): Promise<readonly TrustchainStreamView[]> {
  return sdk.getStreams(trustchain, identity.memberCredentials, {
    pathPrefix: `${trustchain.applicationPath}/`,
    ignorePermissionsChecks: true,
  });
}

function openStreamsHolding(
  streams: readonly TrustchainStreamView[],
  agentPublicKey: string,
): TrustchainStreamView[] {
  return streams.filter(
    stream => !stream.closed && stream.members.some(({ id }) => sameId(id, agentPublicKey)),
  );
}

/** The agent alone, or with this wallet's member for streams the web app created before. */
function assertAgentStream(
  stream: TrustchainStreamView,
  agentPublicKey: string,
  currentMember: TrustchainMember,
): void {
  const agent = stream.members.find(({ id }) => sameId(id, agentPublicKey));
  const wallet = stream.members.find(({ id }) => sameId(id, currentMember.id));
  const expectedSize = wallet === undefined ? 1 : 2;
  const walletPermissionsMatch =
    wallet === undefined || wallet.permissions === currentMember.permissions;
  if (
    stream.members.length !== expectedSize ||
    agent === undefined ||
    !isAgentMember(agent) ||
    !walletPermissionsMatch
  ) {
    throw new AgentStreamMismatchError(stream.path);
  }
}

async function saveRestoredTrustchain(
  store: IdentityStorePort,
  identity: App18Identity,
  trustchain: Trustchain,
): Promise<void> {
  const unchanged =
    trustchain.applicationPath === identity.trustchain.applicationPath &&
    trustchain.walletSyncEncryptionKey === identity.trustchain.walletSyncEncryptionKey;
  if (unchanged) return;
  await assertStoredFor(store, identity.memberCredentials);
  await store.saveComplete({ memberCredentials: identity.memberCredentials, trustchain });
}
