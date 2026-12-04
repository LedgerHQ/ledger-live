import type {
  MemberCredentials,
  Trustchain,
  TrustchainDeviceCallbacks,
  TrustchainMember,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import { mockApp18Identity } from "@domain/entity-agent-intent-identity/schema.mock";
import type { AgentDeviceSession } from "../ports/agentTrustchain";
import type { TrustchainStreamView } from "../ports/trustchain";
import { buildCredentials, buildMember, buildStream, createDependencies } from "./identityTestKit";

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
): TrustchainStreamView {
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

/** `getStreams` answers each call with the next listing, then keeps the last one. */
export function createAgentSession(listings: readonly (readonly TrustchainStreamView[])[] = [[]]) {
  let call = 0;
  const callbacks: TrustchainDeviceCallbacks = {};
  const sdk = {
    restoreTrustchain: jest
      .fn<Promise<Trustchain>, [Trustchain, MemberCredentials]>()
      .mockImplementation(trustchain => Promise.resolve(trustchain)),
    getApplicationStream: jest
      .fn<
        Promise<TrustchainStreamView | undefined>,
        [Trustchain, MemberCredentials, { readonly ignorePermissionsChecks?: boolean }?]
      >()
      .mockResolvedValue(buildStream([buildMember()])),
    getStreams: jest
      .fn<
        Promise<readonly TrustchainStreamView[]>,
        [Trustchain, MemberCredentials, { readonly pathPrefix: string }]
      >()
      .mockImplementation(() => {
        const listing = listings[Math.min(call, listings.length - 1)] ?? [];
        call += 1;
        return Promise.resolve(listing);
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
      .mockResolvedValue("m/0'/16'/1'"),
  };
  const session: AgentDeviceSession = { sdk, deviceId: DEVICE_ID, callbacks };
  const { store } = createDependencies();
  const identity = walletIdentity();
  store.load.mockResolvedValue({ status: "unverified", identity });
  return { sdk, session, store, identity, callbacks, dependencies: { store, session } };
}
