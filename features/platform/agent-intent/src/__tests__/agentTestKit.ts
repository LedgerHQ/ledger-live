import type {
  MemberCredentials,
  Trustchain,
  TrustchainDeviceCallbacks,
  TrustchainMember,
  TrustchainStream,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import { mockApp18Identity } from "@domain/entity-agent-intent-identity/schema.mock";
import type { PossibleCommit } from "../ports/agents";
import type { AgentDeviceSession } from "../ports/agentTrustchain";
import { buildCredentials, buildMember, buildStream, createDependencies } from "./identityTestKit";

export function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  const settle: { resolve?: (value: T) => void } = {};
  const promise = new Promise<T>(resolve => {
    settle.resolve = resolve;
  });
  return { promise, resolve: value => settle.resolve?.(value) };
}

/** A `PossibleCommitStorePort` over a map, ignoring expired records as the port says. */
export function createPossibleCommitStore() {
  const marks = new Map<string, PossibleCommit>();
  const live = () => [...marks.values()].filter(mark => Date.parse(mark.keepUntil) > Date.now());
  const of = (agentKey: string, trustchainId?: string) =>
    live().filter(
      mark =>
        mark.agentKey === agentKey &&
        (trustchainId === undefined || mark.trustchainId === trustchainId),
    );
  const forgetWhere = (match: (mark: PossibleCommit) => boolean) => {
    for (const [key, mark] of marks) if (match(mark)) marks.delete(key);
  };
  const possibleCommits = {
    mark: jest.fn(async (commit: PossibleCommit) => void marks.set(commit.attempt, commit)),
    forget: jest.fn(async (attempt: string) => void marks.delete(attempt)),
    hasForAgent: jest.fn(
      async (agentKey: string, trustchainId?: string) => of(agentKey, trustchainId).length > 0,
    ),
    hasUnlistedStreamForAgent: jest.fn(
      async (agentKey: string, trustchainId: string, listedStreamPaths: readonly string[]) =>
        of(agentKey, trustchainId).some(
          mark =>
            mark.accountAccess !== true &&
            (mark.streamPath === undefined || !listedStreamPaths.includes(mark.streamPath)),
        ),
    ),
    hasAccountAccessForAgent: jest.fn(async (agentKey: string, trustchainId: string) =>
      of(agentKey, trustchainId).some(mark => mark.accountAccess === true),
    ),
    forgetAccountAccessForAgent: jest.fn(async (agentKey: string, trustchainId: string) =>
      forgetWhere(
        mark =>
          mark.agentKey === agentKey &&
          mark.trustchainId === trustchainId &&
          mark.accountAccess === true,
      ),
    ),
    forgetAgent: jest.fn(async (agentKey: string, trustchainId: string) =>
      forgetWhere(mark => mark.agentKey === agentKey && mark.trustchainId === trustchainId),
    ),
  };
  return { marks, possibleCommits };
}

export const APPLICATION_PATH = "m/0'/18'/0'";
export const AGENT_PUBKEY = `02${"00000002"}${"0".repeat(56)}`;
export const AGENT_OBJECT_PATH = `${APPLICATION_PATH}/1'`;
export const DEVICE_ID = "device-1";

export const agentKey = { publicKey: AGENT_PUBKEY, name: "Portfolio Bot" };

export function agentMember(overrides: Partial<TrustchainMember> = {}): TrustchainMember {
  return { id: AGENT_PUBKEY, name: "Portfolio Bot", permissions: 0x00, ...overrides };
}

export function agentStream(
  path: string,
  members: TrustchainMember[] = [agentMember()],
  closed = false,
): TrustchainStream {
  return { path, members, closed };
}

export function walletIdentity() {
  return mockApp18Identity({
    memberCredentials: buildCredentials(),
    trustchain: {
      rootId: "root-1",
      walletSyncEncryptionKey: "aa",
      applicationPath: APPLICATION_PATH,
    },
  });
}

export const APP_16_STREAM_PATH = "m/0'/16'/1'";
const APP_16_PREFIX = "m/0'/16'/";

/**
 * `getStreams` answers each App-18 call with the next listing, then keeps the last one. An App-16
 * listing shows one open Ledger Sync stream holding every member the grants added.
 */
export function createAgentSession(listings: readonly (readonly TrustchainStream[])[] = [[]]) {
  let call = 0;
  const callbacks: TrustchainDeviceCallbacks = {};
  const sdk = {
    restoreTrustchain: jest
      .fn<Promise<Trustchain>, [Trustchain, MemberCredentials]>()
      .mockImplementation(trustchain => Promise.resolve(trustchain)),
    getApplicationStream: jest
      .fn<
        Promise<TrustchainStream | undefined>,
        [Trustchain, MemberCredentials, { readonly ignorePermissionsChecks?: boolean }?]
      >()
      .mockResolvedValue(buildStream([buildMember()])),
    getStreams: jest
      .fn<
        Promise<TrustchainStream[]>,
        [Trustchain, MemberCredentials, { readonly pathPrefix: string }]
      >()
      .mockImplementation((...[, , { pathPrefix }]) => {
        if (pathPrefix === APP_16_PREFIX) return Promise.resolve(app16Streams());
        const listing = listings[Math.min(call, listings.length - 1)] ?? [];
        call += 1;
        return Promise.resolve([...listing]);
      }),
    createStreamWithDevice: jest
      .fn<
        Promise<void>,
        [string, Trustchain, string, TrustchainMember, TrustchainDeviceCallbacks?]
      >()
      .mockResolvedValue(undefined),
    closeStreamWithDevice: jest
      .fn<Promise<boolean>, [string, Trustchain, string, TrustchainDeviceCallbacks?]>()
      .mockResolvedValue(true),
    addMemberToApplicationWithDevice: jest
      .fn<Promise<string>, [string, Trustchain, TrustchainMember, TrustchainDeviceCallbacks?]>()
      .mockResolvedValue(APP_16_STREAM_PATH),
  };
  const app16Streams = (): TrustchainStream[] => [
    {
      path: APP_16_STREAM_PATH,
      members: sdk.addMemberToApplicationWithDevice.mock.calls.map(([, , member]) => member),
      closed: false,
    },
  ];
  const session: AgentDeviceSession = { sdk, deviceId: DEVICE_ID, callbacks };
  const { store } = createDependencies();
  const identity = walletIdentity();
  store.load.mockResolvedValue({ status: "unverified", identity });
  return {
    sdk,
    session,
    store,
    identity,
    callbacks,
    app16Streams,
    dependencies: { store, session },
  };
}

// CI test, do not merge
