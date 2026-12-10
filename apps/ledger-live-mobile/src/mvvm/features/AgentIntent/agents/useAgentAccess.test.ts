import type { TrustchainSession } from "@features/platform-intent-wallet-sync";
import {
  setMemberCredentials,
  setTrustchain,
  trustchainSelector,
} from "@ledgerhq/ledger-key-ring-protocol/store";
import type {
  MemberCredentials,
  Trustchain,
  TrustchainMember,
  TrustchainSDK,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import { act, renderHook } from "@tests/test-renderer";
import { buildDeviceConnection } from "../../WalletSync/deviceIntents/__tests__/ledgerSyncIntentTestKit";
import { useAgentAccess } from "./useAgentAccess";

const AGENT_KEY = `03${"ab".repeat(32)}`;
const MEMBER_CREDENTIALS: MemberCredentials = {
  pubkey: `02${"a".repeat(64)}`,
  privatekey: "1".repeat(64),
};
const LEDGER_SYNC: Trustchain = {
  rootId: "ledger-sync-root",
  applicationPath: "m/0'/16'/0'",
  walletSyncEncryptionKey: "key",
};
const ROTATED: Trustchain = { ...LEDGER_SYNC, applicationPath: "m/0'/16'/1'" };
const AGENT_MEMBER: TrustchainMember = { id: AGENT_KEY.toUpperCase(), name: "Bot", permissions: 1 };
const INSTANCE_MEMBER: TrustchainMember = {
  id: MEMBER_CREDENTIALS.pubkey,
  name: "Phone",
  permissions: 0xffffffff,
};

const mockGetMembers = jest.fn<ReturnType<TrustchainSDK["getMembers"]>, []>();
const mockRemoveMember = jest.fn<
  ReturnType<TrustchainSDK["removeMember"]>,
  Parameters<TrustchainSDK["removeMember"]>
>();
const mockCreateSessionSdk = jest.fn();

jest.mock("../../WalletSync/hooks/useTrustchainSdk", () => ({
  useTrustchainSdk: () => ({ getMembers: mockGetMembers }),
  useTrustchainSdkSetup: () => ({
    context: { apiBaseUrl: jest.requireActual("~/setup").appConfig.trustchainApiBaseUrl },
    isMockEnv: false,
  }),
}));

jest.mock("../../WalletSync/deviceIntents/useCreateSessionSdk", () => ({
  useCreateSessionSdk: () => mockCreateSessionSdk,
}));

const SESSION: TrustchainSession = {
  sdk: {} as TrustchainSDK,
  deviceId: "compat-1",
  callbacks: {},
  connection: buildDeviceConnection("session-1"),
};

function renderAccess({ withLedgerSync }: Readonly<{ withLedgerSync: boolean }>) {
  const rendered = renderHook(() => useAgentAccess());
  if (withLedgerSync) {
    act(() => {
      rendered.store.dispatch(setTrustchain(LEDGER_SYNC));
      rendered.store.dispatch(setMemberCredentials(MEMBER_CREDENTIALS));
    });
  }
  return rendered;
}

describe("useAgentAccess", () => {
  beforeEach(() => {
    mockGetMembers.mockReset().mockResolvedValue([INSTANCE_MEMBER, AGENT_MEMBER]);
    mockRemoveMember.mockReset().mockResolvedValue(ROTATED);
    mockCreateSessionSdk.mockReset().mockReturnValue({ removeMember: mockRemoveMember });
  });

  it("should share accounts through the Ledger Sync trustchain of the identity's backend", () => {
    const { result } = renderAccess({ withLedgerSync: true });

    expect(result.current.ledgerSync()).toEqual({
      rootId: LEDGER_SYNC.rootId,
      applicationPath: LEDGER_SYNC.applicationPath,
      environment: result.current.environment(),
    });
  });

  it("should share no accounts without Ledger Sync", () => {
    const { result } = renderAccess({ withLedgerSync: false });

    expect(result.current.ledgerSync()).toBeUndefined();
  });

  it("should tell whether the agent is a Ledger Sync member", async () => {
    const { result } = renderAccess({ withLedgerSync: true });
    const membership = result.current.app16Membership(SESSION);

    expect(await membership.hasMember(AGENT_KEY)).toBe(true);
    expect(await membership.hasMember(`03${"cd".repeat(32)}`)).toBe(false);
  });

  it("should not know the agent's account access when Ledger Sync is off or unreadable", async () => {
    const withoutLedgerSync = renderAccess({ withLedgerSync: false }).result;
    expect(
      await withoutLedgerSync.current.app16Membership(SESSION).hasMember(AGENT_KEY),
    ).toBeUndefined();

    mockGetMembers.mockRejectedValue(new Error("unreachable"));
    const unreadable = renderAccess({ withLedgerSync: true }).result;
    expect(await unreadable.current.app16Membership(SESSION).hasMember(AGENT_KEY)).toBeUndefined();
  });

  it("should remove the agent from Ledger Sync on the device session and keep the rotated trustchain", async () => {
    const { result, store } = renderAccess({ withLedgerSync: true });

    await act(() => result.current.app16Membership(SESSION).removeMember(AGENT_KEY));

    expect(mockCreateSessionSdk).toHaveBeenCalledWith(SESSION.connection);
    expect(mockRemoveMember).toHaveBeenCalledWith(
      "compat-1",
      LEDGER_SYNC,
      MEMBER_CREDENTIALS,
      AGENT_MEMBER,
      SESSION.callbacks,
    );
    expect(trustchainSelector(store.getState())).toEqual(ROTATED);
  });

  it("should leave Ledger Sync untouched when the agent is not a member", async () => {
    mockGetMembers.mockResolvedValue([INSTANCE_MEMBER]);
    const { result, store } = renderAccess({ withLedgerSync: true });

    await act(() => result.current.app16Membership(SESSION).removeMember(AGENT_KEY));

    expect(mockRemoveMember).not.toHaveBeenCalled();
    expect(trustchainSelector(store.getState())).toEqual(LEDGER_SYNC);
  });
});
