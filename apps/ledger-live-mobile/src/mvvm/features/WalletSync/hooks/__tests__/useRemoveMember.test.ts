import { renderHook, waitFor } from "@tests/test-renderer";
import { Device } from "@ledgerhq/live-common/hw/actions/types";
import { KeyRingMemberIdSchema } from "@domain/entity-key-ring";
import type { KeyRingMember } from "@features/platform-key-ring";
import { ScreenName } from "~/const";
import { useRemoveMember } from "../useRemoveMember";
import { SceneKind } from "../useFollowInstructionDrawer";

const mockNavigate = jest.fn();
const mockNavigation = { navigate: mockNavigate };
const mockRemoveMember = jest.fn();

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => mockNavigation,
}));

jest.mock("@features/platform-ledger-sync", () => ({
  ...jest.requireActual("@features/platform-ledger-sync"),
  useLedgerSyncMemberRemoval: () => mockRemoveMember,
}));

jest.mock("../useKeyRingClient", () => {
  const client = {};
  return { useKeyRingClient: () => client };
});

jest.mock("../useDestroyTrustchain", () => ({
  useDestroyTrustchain: () => ({
    deleteMutation: { isPending: false, error: null, mutateAsync: jest.fn() },
  }),
}));

const device = { deviceId: "device-id" } as Device;
const member: KeyRingMember = { id: KeyRingMemberIdSchema.parse("member-id"), name: "Phone" };

describe("useRemoveMember", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("does not remove anything without a device", () => {
    const { result } = renderHook(() => useRemoveMember({ device: null, member }));

    expect(mockRemoveMember).not.toHaveBeenCalled();
    expect(result.current.scene.kind).toBe(SceneKind.Loader);
  });

  it("does not remove anything without a member", () => {
    renderHook(() => useRemoveMember({ device, member: null }));

    expect(mockRemoveMember).not.toHaveBeenCalled();
  });

  it("removes the member with the legacy device id and navigates once removed", async () => {
    mockRemoveMember.mockImplementation(async ({ onRemoved }) => {
      onRemoved();
      return { type: "done" };
    });

    renderHook(() => useRemoveMember({ device, member }));

    await waitFor(() => expect(mockRemoveMember).toHaveBeenCalledTimes(1));
    expect(mockRemoveMember).toHaveBeenCalledWith(
      expect.objectContaining({ legacyDeviceId: "device-id", member }),
    );
    expect(mockNavigate).toHaveBeenCalledWith(ScreenName.WalletSyncManageInstancesSuccess, {
      member,
    });
  });

  it("shows the device instructions while the device interaction is requested", async () => {
    mockRemoveMember.mockImplementation(async ({ callbacks }) => {
      callbacks.onStartRequestUserInteraction();
      return new Promise(() => {});
    });

    const { result } = renderHook(() => useRemoveMember({ device, member }));

    await waitFor(() => expect(result.current.scene.kind).toBe(SceneKind.DeviceInstructions));
  });

  it("shows the key error when the member is not allowed", async () => {
    mockRemoveMember.mockResolvedValue({
      type: "failed",
      reason: "not-allowed",
      error: new Error("not allowed"),
    });

    const { result } = renderHook(() => useRemoveMember({ device, member }));

    await waitFor(() => expect(result.current.scene.kind).toBe(SceneKind.KeyError));
  });

  it("shows the generic error for any other failure", async () => {
    const error = new Error("boom");
    mockRemoveMember.mockResolvedValue({ type: "failed", reason: "unknown", error });

    const { result } = renderHook(() => useRemoveMember({ device, member }));

    await waitFor(() =>
      expect(result.current.scene).toEqual({ kind: SceneKind.GenericError, error }),
    );
  });
});
