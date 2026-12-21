import { setOverride } from "@shared/feature-flags";
import { act, renderHook, waitFor, withFlagOverrides } from "tests/testSetup";
import { useGetMembers } from "../hooks/useGetMembers";
import { KeyRingMemberIdSchema } from "@domain/entity-key-ring";
import {
  commitKeyRingTree,
  type KeyRingMember,
  type KeyRingStream,
} from "@features/platform-key-ring";
import { keyRingTreeUpdateFixture } from "@features/platform-key-ring/testing";
import { mockKeyRingTreeRecord } from "@domain/entity-key-ring/schema.mock";
import { simpleTrustChain } from "./shared";

const mockInstances: KeyRingMember[] = [
  { id: KeyRingMemberIdSchema.parse("1"), name: "Desktop" },
  { id: KeyRingMemberIdSchema.parse("2"), name: "Mobile" },
];

const Mocks = {
  listMembers: jest.fn().mockResolvedValue(mockInstances),
  handleError: jest.fn(),
  getStream: jest.fn<KeyRingStream | null, []>(() => null),
};

// One client per flag environment, as the app rebuilds its client when the environment changes.
jest.mock("../hooks/useKeyRingClient", () => {
  const { fakeKeyRingClient } = jest.requireActual("@features/platform-key-ring/testing");
  const { KeyRingTreeIdSchema } = jest.requireActual("@domain/entity-key-ring");
  const { useFeature } = jest.requireActual("@features/platform-feature-flags");
  const stream = {
    ref: { treeId: KeyRingTreeIdSchema.parse("tree"), streamPath: "m/0'/16'/0'" },
    withAuth: jest.fn(),
    encrypt: jest.fn(),
    decrypt: jest.fn(),
  };
  const buildClient = () =>
    fakeKeyRingClient({
      listMembers: (...args: unknown[]) => Mocks.listMembers(...args),
      getStream: () => Mocks.getStream() ?? stream,
    });
  const clients = { PROD: buildClient(), STAGING: buildClient() };
  return {
    useKeyRingClient: () =>
      clients[useFeature("lldWalletSync")?.params?.environment === "STAGING" ? "STAGING" : "PROD"],
  };
});

jest.mock("../hooks/walletSync.hooks", () => ({
  useLifeCycle: () => ({ handleError: Mocks.handleError }),
}));

const initialStateWithTrustchain = {
  trustchain: {
    trustchain: simpleTrustChain,
    memberCredentials: { pubkey: "pk", privatekey: "sk" },
  },
};

function environmentFlag(environment: "PROD" | "STAGING") {
  return { enabled: true, params: { environment } };
}

describe("useGetMembers", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Mocks.listMembers.mockResolvedValue(mockInstances);
  });

  it("should fetch the members again after a key rotation", async () => {
    let streamPath = "m/0'/16'/0'";
    Mocks.getStream.mockImplementation(
      () => ({ ref: { treeId: simpleTrustChain.rootId, streamPath } }) as KeyRingStream,
    );
    const { result, store } = renderHook(() => useGetMembers(), {
      initialState: initialStateWithTrustchain,
    });
    await waitFor(() => expect(result.current.instances).toEqual(mockInstances));
    expect(Mocks.listMembers).toHaveBeenCalledTimes(1);

    streamPath = "m/0'/16'/1'";
    act(() => {
      store.dispatch(
        commitKeyRingTree(
          keyRingTreeUpdateFixture(mockKeyRingTreeRecord({ applicationPath: streamPath })),
        ),
      );
    });

    await waitFor(() => expect(Mocks.listMembers).toHaveBeenCalledTimes(2));
  });

  it("should return instances when query succeeds", async () => {
    const { result } = renderHook(() => useGetMembers(), {
      initialState: initialStateWithTrustchain,
    });

    await waitFor(() => expect(result.current.isMembersLoading).toBe(false));
    expect(result.current.instances).toEqual(mockInstances);
    expect(result.current.isError).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it("should fetch the members again when the flag environment changes", async () => {
    const { result, store } = renderHook(() => useGetMembers(), {
      initialState: {
        ...withFlagOverrides({ lldWalletSync: environmentFlag("PROD") }),
        ...initialStateWithTrustchain,
      },
    });
    await waitFor(() => expect(result.current.instances).toEqual(mockInstances));
    expect(Mocks.listMembers).toHaveBeenCalledTimes(1);

    act(() => {
      store.dispatch(setOverride({ key: "lldWalletSync", value: environmentFlag("STAGING") }));
    });

    await waitFor(() => expect(Mocks.listMembers).toHaveBeenCalledTimes(2));
  });

  it("should call handleError when query fails", async () => {
    const err = new Error("Trustchain not found");
    Mocks.listMembers.mockRejectedValue(err);

    const { result } = renderHook(() => useGetMembers(), {
      initialState: initialStateWithTrustchain,
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toEqual(err);
    expect(Mocks.handleError).toHaveBeenCalledWith(err);
  });

  it("should not fetch when trustchain or memberCredentials missing", async () => {
    const { result } = renderHook(() => useGetMembers(), {
      initialState: {},
    });

    await waitFor(() => expect(result.current.isMembersLoading).toBe(false));
    expect(Mocks.listMembers).not.toHaveBeenCalled();
  });
});
