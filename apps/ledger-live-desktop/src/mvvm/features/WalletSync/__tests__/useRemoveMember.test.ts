import { renderHook, waitFor } from "tests/testSetup";
import { Flow, Step } from "~/renderer/reducers/walletSync";
import { useRemoveMember } from "../hooks/useRemoveMember";
import { KeyRingMemberIdSchema } from "@domain/entity-key-ring";
import {
  classifyKeyRingError,
  toKeyRingError,
  type KeyRingMember,
} from "@features/platform-key-ring";
import { keyRingTreeUpdateFixture } from "@features/platform-key-ring/testing";
import { mockKeyRingTreeRecord } from "@domain/entity-key-ring/schema.mock";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { INITIAL_STATE as INITIAL_STATE_SETTINGS } from "~/renderer/reducers/settings";

const mockDevice = { deviceId: "device-1", modelId: DeviceModelId.stax, wired: true };
const mockMember: KeyRingMember = {
  id: KeyRingMemberIdSchema.parse("member-1"),
  name: "iPhone",
};
const ROTATED_TREE_RECORD = mockKeyRingTreeRecord({ applicationPath: "m/0'/16'/1'" });

function keyRingError(name: string): Error {
  const error = toKeyRingError(Object.assign(new Error(name), { name }));
  if (!error) throw new Error(`${name} is not a key ring error`);
  return error;
}

const Mocks = {
  removeMember: jest.fn(),
  setFlow: jest.fn(),
  committedTree: jest.fn(),
};

const mockDispatch = jest.fn((action: { type?: string; payload?: unknown }) => {
  if (action.type === "WALLET_SYNC_CHANGE_FLOW") Mocks.setFlow(action.payload);
  else Mocks.committedTree(action.payload ?? action);
});

jest.mock("LLD/hooks/redux", () => {
  const actual = jest.requireActual("LLD/hooks/redux");
  return {
    ...actual,
    useDispatch: () => mockDispatch,
  };
});

jest.mock("../hooks/useKeyRingClient", () => ({
  useKeyRingClient: () => ({ removeMember: Mocks.removeMember }),
}));

const initialState = {
  trustchain: mockKeyRingState(),
  settings: INITIAL_STATE_SETTINGS,
};

describe("useRemoveMember", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should call onRetry when device is null", async () => {
    const { result } = renderHook(() => useRemoveMember({ device: null, member: mockMember }), {
      initialState,
    });

    await waitFor(() => {
      expect(Mocks.setFlow).toHaveBeenCalledWith({
        flow: Flow.ManageInstances,
        step: Step.DeviceActionInstance,
      });
    });
    // removeMember also runs and throws "Device not found", so error is set
    await waitFor(() => expect(result.current.error).toBeInstanceOf(Error));
    expect(result.current.error?.message).toBe("Device not found");
  });

  it("should call onResetFlow when member is null", async () => {
    const { result } = renderHook(() => useRemoveMember({ device: mockDevice, member: null }), {
      initialState,
    });

    await waitFor(() => {
      expect(Mocks.setFlow).toHaveBeenCalledWith({
        flow: Flow.ManageInstances,
        step: Step.SynchronizedInstances,
      });
    });
    expect(result.current.error).toBeNull();
  });

  it.each([
    ["key tree", { trustchain: null }],
    ["member key", { memberCredentials: null }],
  ])(
    "should fail as a removed member without calling the key ring when there is no %s",
    async (_missing, state) => {
      const { result } = renderHook(
        () => useRemoveMember({ device: mockDevice, member: mockMember }),
        { initialState: { ...initialState, trustchain: mockKeyRingState(state) } },
      );

      await waitFor(() => expect(result.current.error).toBeInstanceOf(Error));
      expect(classifyKeyRingError(result.current.error)).toBe("member-removed");
      expect(Mocks.removeMember).not.toHaveBeenCalled();
      expect(Mocks.setFlow).not.toHaveBeenCalledWith({
        flow: Flow.ManageInstances,
        step: Step.UnsecuredLedger,
      });
    },
  );

  it("should remove member and transition to success step on success", async () => {
    Mocks.removeMember.mockResolvedValue(keyRingTreeUpdateFixture(ROTATED_TREE_RECORD));

    const { result } = renderHook(
      () => useRemoveMember({ device: mockDevice, member: mockMember }),
      { initialState },
    );

    await waitFor(() => {
      expect(Mocks.removeMember).toHaveBeenCalledWith(expect.anything(), {
        legacyDeviceId: mockDevice.deviceId,
        member: mockMember,
        callbacks: expect.objectContaining({
          onStartRequestUserInteraction: expect.any(Function),
          onEndRequestUserInteraction: expect.any(Function),
        }),
      });
    });

    await waitFor(() => {
      expect(Mocks.committedTree).toHaveBeenCalledWith(ROTATED_TREE_RECORD);
      expect(Mocks.setFlow).toHaveBeenCalledWith({
        flow: Flow.ManageInstances,
        step: Step.InstanceSuccesfullyDeleted,
      });
    });
    expect(result.current.error).toBeNull();
  });

  it("should set error and dispatch UnsecuredLedger on TrustchainNotAllowed, without a restore or a retry", async () => {
    const notAllowed = keyRingError("TrustchainNotAllowed");
    Mocks.removeMember.mockRejectedValue(notAllowed);

    const { result } = renderHook(
      () => useRemoveMember({ device: mockDevice, member: mockMember }),
      { initialState },
    );

    await waitFor(() => expect(Mocks.removeMember).toHaveBeenCalled());
    await waitFor(() => {
      expect(Mocks.setFlow).toHaveBeenCalledWith({
        flow: Flow.ManageInstances,
        step: Step.UnsecuredLedger,
      });
    });
    await waitFor(() => expect(result.current.error).toBe(notAllowed));
    expect(Mocks.removeMember).toHaveBeenCalledTimes(1);
    expect(Mocks.committedTree).not.toHaveBeenCalled();
  });

  it.each([
    ["a refusal on the device", "UserRefusedOnDevice", "user-refused"],
    [
      "a device of another seed",
      "TrustchainAlreadyInitializedWithOtherSeed",
      "member-of-other-tree",
    ],
    ["a removed instance", "TrustchainEjected", "member-removed"],
  ])(
    "should keep the error on %s, without the unsecured ledger step",
    async (_case, v1Name, expectedCategory) => {
      const failure = keyRingError(v1Name);
      Mocks.removeMember.mockRejectedValue(failure);

      const { result } = renderHook(
        () => useRemoveMember({ device: mockDevice, member: mockMember }),
        { initialState },
      );

      await waitFor(() => expect(result.current.error).toBe(failure));
      expect(classifyKeyRingError(result.current.error)).toBe(expectedCategory);
      expect(Mocks.committedTree).not.toHaveBeenCalled();
      expect(Mocks.setFlow).not.toHaveBeenCalled();
    },
  );

  it("should set error on generic error", async () => {
    Mocks.removeMember.mockRejectedValue(new Error("Device not found"));

    const { result } = renderHook(
      () => useRemoveMember({ device: mockDevice, member: mockMember }),
      { initialState },
    );

    await waitFor(() => expect(Mocks.removeMember).toHaveBeenCalled());
    await waitFor(() => expect(result.current.error).toBeInstanceOf(Error));
    expect(result.current.error?.message).toBe("Device not found");
  });
});
