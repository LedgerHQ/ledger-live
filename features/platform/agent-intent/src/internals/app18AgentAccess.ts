import type { App18Identity } from "@domain/entity-agent-intent-identity";
import type {
  Trustchain,
  TrustchainMember,
  TrustchainStream,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import {
  AgentApp18AccessLostError,
  AgentLegacyAccessError,
  AgentStreamMismatchError,
  AgentStreamNotListedError,
  AgentStreamStillOpenError,
  App18StreamMissingError,
  App18StreamRotatedError,
} from "../errors";
import type { App18AgentAccess } from "../agents/agentAccess";
import { encodeAgentMemberName, isAgentMember } from "./agentIntentSdk/agentMembers";
import { findOpenAgentSubtreeStream, nextAgentSubtreePath } from "./agentIntentSdk/agentStreams";
import { APP_18_AGENT_PERMISSIONS } from "./constants";
import { ownMemberOf } from "./ownMember";
import { assertStoredFor, sameId } from "./storedIdentity";
import type { AgentDeviceSession } from "../ports/agentTrustchain";
import type { IdentityStorePort } from "../ports/identityStore";

export type AgentAccessDependencies = {
  readonly store: IdentityStorePort;
  readonly session: AgentDeviceSession;
};

export type AgentKey = { readonly publicKey: string; readonly name: string };

export type AddAgentInput = {
  readonly identity: App18Identity;
  readonly agent: AgentKey;
  /** Runs right before the device writes, after every read; throws to stop the step. */
  readonly beforeDeviceWrite?: () => void;
};

/** Idempotent: an agent already holding its open stream needs no device step. */
export async function addAgentToApp18(
  { store, session }: AgentAccessDependencies,
  { identity, agent, beforeDeviceWrite }: AddAgentInput,
): Promise<App18AgentAccess> {
  const { memberCredentials } = identity;
  await assertStoredFor(store, memberCredentials);

  const { sdk, deviceId, callbacks } = session;
  const trustchain = await sdk.restoreTrustchain(identity.trustchain, memberCredentials);
  const application = await readApplicationStream(sdk, trustchain, identity);
  const currentMember = ownMemberOf(application, memberCredentials);
  assertNotInSharedStream(application, agent.publicKey);
  const streams = await listAgentStreams(session, trustchain, identity);
  let stream = findOpenAgentSubtreeStream(trustchain.applicationPath, streams, agent.publicKey);

  if (stream === undefined) {
    const path = nextAgentSubtreePath(trustchain.applicationPath, agent.publicKey, streams);
    const member: TrustchainMember = {
      id: agent.publicKey,
      name: encodeAgentMemberName(agent.name),
      permissions: APP_18_AGENT_PERMISSIONS,
    };
    beforeDeviceWrite?.();
    await sdk.createStreamWithDevice(deviceId, trustchain, path, member, callbacks);
    // Only the stream this step wrote: another open one of the agent may come from elsewhere.
    const refreshed = await listAgentStreams(session, trustchain, identity);
    stream = refreshed.find(listed => listed.path === path && !listed.closed);
    if (stream === undefined) throw new AgentStreamNotListedError(path);
    // Another wallet may have put the agent in the shared stream during the prompt.
    assertNotInSharedStream(
      await readApplicationStream(sdk, trustchain, identity),
      agent.publicKey,
    );
  }

  // Last, also for a reused stream: a rotation meanwhile would leave the access in a closed
  // generation.
  await assertNotRotated(sdk, identity, trustchain);
  assertAgentStream(stream, agent.publicKey, currentMember);
  await saveRestoredTrustchain(store, identity, trustchain);
  return { trustchainId: identity.trustchain.rootId, streamPath: stream.path };
}

/**
 * After a later step, or before reusing an earlier result: the agent's stream is still open in the
 * current generation, holding the agent. Another wallet may have rotated App-18 or removed the agent
 * meanwhile.
 */
export async function assertAgentAccessCurrent(
  { session }: Pick<AgentAccessDependencies, "session">,
  {
    identity,
    agentPublicKey,
    access,
  }: { identity: App18Identity; agentPublicKey: string; access: App18AgentAccess },
): Promise<void> {
  const current = await session.sdk.restoreTrustchain(
    identity.trustchain,
    identity.memberCredentials,
  );
  if (!access.streamPath.startsWith(`${current.applicationPath}/`)) {
    throw new App18StreamRotatedError();
  }
  const open = (await listAgentStreams(session, current, identity)).some(
    stream =>
      stream.path === access.streamPath &&
      !stream.closed &&
      stream.members.some(({ id }) => sameId(id, agentPublicKey)),
  );
  if (!open) throw new AgentApp18AccessLostError(access.streamPath);
}

export type RemoveAgentInput = {
  readonly identity: App18Identity;
  readonly agentPublicKey: string;
  /**
   * Runs once the removal is known to be possible, before any stream is closed, with their paths
   * and the paths of every listed stream, open or closed.
   */
  readonly beforeClosing?: (
    paths: readonly string[],
    listedPaths: readonly string[],
  ) => Promise<void>;
  /** Runs right before each close is sent to the device; throws to stop the removal. */
  readonly beforeDeviceWrite?: () => void;
};

/** Closes every open stream holding the agent; none open means nothing to sign. */
export async function removeAgentFromApp18(
  { store, session }: AgentAccessDependencies,
  { identity, agentPublicKey, beforeClosing, beforeDeviceWrite }: RemoveAgentInput,
): Promise<{ readonly closedPaths: readonly string[] }> {
  await assertStoredFor(store, identity.memberCredentials);
  const { sdk, deviceId, callbacks } = session;
  const trustchain = await sdk.restoreTrustchain(identity.trustchain, identity.memberCredentials);
  assertNotInSharedStream(await readApplicationStream(sdk, trustchain, identity), agentPublicKey);
  const listed = await listAgentStreams(session, trustchain, identity);
  const targets = openStreamsHolding(listed, agentPublicKey);
  // Closing a stream another member shares would take its access too.
  for (const target of targets) {
    const sharedWithOthers = target.members.some(
      ({ id }) => !sameId(id, agentPublicKey) && !sameId(id, identity.memberCredentials.pubkey),
    );
    if (sharedWithOthers) throw new AgentStreamMismatchError(target.path);
  }

  await beforeClosing?.(
    targets.map(({ path }) => path),
    listed.map(({ path }) => path),
  );
  // One device prompt at a time.
  for (const target of targets) {
    beforeDeviceWrite?.();
    await sdk.closeStreamWithDevice(deviceId, trustchain, target.path, callbacks);
  }
  // Also without targets: another wallet may have given the agent a stream, or put it in the
  // shared one, while `beforeClosing` and the device prompts ran.
  assertNotInSharedStream(await readApplicationStream(sdk, trustchain, identity), agentPublicKey);
  const relisted = await listAgentStreams(session, trustchain, identity);
  // The SDK sends no close for a stream its own fetch misses, so only a closed listing proves it.
  const notClosed = targets.find(
    ({ path }) => !relisted.some(stream => stream.path === path && stream.closed),
  );
  const stillOpen = openStreamsHolding(relisted, agentPublicKey)[0] ?? notClosed;
  if (stillOpen !== undefined) throw new AgentStreamStillOpenError(stillOpen.path);
  // After the reads: a rotation in the meantime would hide its new generation from them.
  await assertNotRotated(sdk, identity, trustchain);
  await saveRestoredTrustchain(store, identity, trustchain);
  return { closedPaths: targets.map(({ path }) => path) };
}

/** A rotation only raises the generation, so an unchanged path proves the reads before were current. */
async function assertNotRotated(
  sdk: AgentDeviceSession["sdk"],
  identity: App18Identity,
  trustchain: Trustchain,
): Promise<void> {
  const current = await sdk.restoreTrustchain(identity.trustchain, identity.memberCredentials);
  if (current.applicationPath !== trustchain.applicationPath) throw new App18StreamRotatedError();
}

function readApplicationStream(
  sdk: AgentDeviceSession["sdk"],
  trustchain: Trustchain,
  identity: App18Identity,
): Promise<TrustchainStream | undefined> {
  return sdk.getApplicationStream(trustchain, identity.memberCredentials, {
    ignorePermissionsChecks: true,
  });
}

/** The wallet does not migrate agents the web app left in the shared App-18 stream. */
function assertNotInSharedStream(
  application: TrustchainStream | undefined,
  agentPublicKey: string,
): void {
  if (application === undefined) throw new App18StreamMissingError();
  const holdsAgentDirectly = application.members.some(({ id }) => sameId(id, agentPublicKey));
  if (!application.closed && holdsAgentDirectly) throw new AgentLegacyAccessError();
}

function listAgentStreams(
  { sdk }: Pick<AgentDeviceSession, "sdk">,
  trustchain: Trustchain,
  identity: App18Identity,
): Promise<readonly TrustchainStream[]> {
  return sdk.getStreams(trustchain, identity.memberCredentials, {
    pathPrefix: `${trustchain.applicationPath}/`,
    ignorePermissionsChecks: true,
  });
}

function openStreamsHolding(
  streams: readonly TrustchainStream[],
  agentPublicKey: string,
): TrustchainStream[] {
  return streams.filter(
    stream => !stream.closed && stream.members.some(({ id }) => sameId(id, agentPublicKey)),
  );
}

/** The agent alone, or with this wallet's member for streams the web app created before. */
function assertAgentStream(
  stream: TrustchainStream,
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
  await store.saveComplete({
    memberCredentials: identity.memberCredentials,
    trustchain: { ...identity.trustchain, ...trustchain },
  });
}
